# Production Payload, PostgreSQL, and Cloudinary setup

This procedure prepares the existing Windows EC2 deployment for Payload CMS. It does not require changing IIS or the current Blue-Green controller. The CI workflow transfers a standalone artifact, backs up PostgreSQL, applies pending Payload migrations once, and only then invokes the existing controller.

## 1. Prepare persistent directories on EC2

Run PowerShell as an administrator and create directories outside the Blue and Green release folders:

Before installing PostgreSQL, re-check the server's current free disk space and memory. An earlier EC2 snapshot in the setup conversation showed about 15 GB free disk and 2.4 GB free memory; those figures may have changed. PostgreSQL data, deployment backups, and two releases all need room, so expand storage or reduce existing usage first if capacity is still tight.

```powershell
Get-PSDrive C | Select-Object `
  @{Name='FreeGB';Expression={[math]::Round($_.Free / 1GB, 1)}}, `
  @{Name='UsedGB';Expression={[math]::Round($_.Used / 1GB, 1)}}
Get-CimInstance Win32_OperatingSystem | Select-Object `
  @{Name='FreeMemoryGB';Expression={[math]::Round($_.FreePhysicalMemory / 1MB, 1)}}
```

```powershell
$root = 'C:\DO NOT DELETE\Allied-web'
New-Item -ItemType Directory -Force -Path `
  "$root\config", `
  "$root\backups\postgres", `
  "$root\postgres-data" | Out-Null
```

Keep PostgreSQL data, the production environment file, and database backups outside `website-releases`, `deployment\incoming`, and any directory the deployment controller replaces.

## 2. Install and secure PostgreSQL

Install a currently supported PostgreSQL Windows release from the official PostgreSQL download page. During setup:

- Use a strong password for the PostgreSQL administrator (`postgres`).
- Use the persistent data directory above if the installer allows it; otherwise keep the installer-selected data directory and record it.
- Keep the default port `5432` unless another local service already uses it.
- Use PostgreSQL client tools (`pg_dump` / `pg_restore`) from the same PostgreSQL major version as the server.
- Bind PostgreSQL to loopback only (`localhost` / `127.0.0.1`) because the database and website are on this EC2 host. Do not open inbound port `5432` in Windows Firewall or the EC2 security group.
- Ensure the PostgreSQL `bin` directory (containing `pg_dump.exe`, `pg_restore.exe`, and `psql.exe`) is on the self-hosted GitHub runner service's `PATH`. Restart that runner service after changing its machine-level `PATH`.
- Install a Node.js version supported by this project (`22.23.4+` or `24.22.1+`) and make sure the self-hosted runner sees that same version on its `PATH`.

Connect locally as the PostgreSQL administrator:

```powershell
psql -h 127.0.0.1 -U postgres -d postgres
```

At the `psql` prompt, create a dedicated application role and database. Enter a unique password at the `\password` prompt; do not reuse the `postgres` administrator password.

```sql
CREATE ROLE allied_payload LOGIN;
\password allied_payload
CREATE DATABASE allied_site OWNER allied_payload;
\q
```

Do not grant the Payload role superuser privileges. The role needs ownership of its application database so Payload migrations can create tables, indexes, and enum types there.

## 3. Create the protected production environment file

Generate a unique Payload secret on EC2 and store it in a password manager as well as the protected file. This PowerShell command prints a random 48-byte URL-safe secret once:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Create `C:\DO NOT DELETE\Allied-web\config\production.env` with UTF-8 text and no BOM. Replace every example value. URL-encode reserved characters in the database username/password. Use the Cloudinary account's API credentials; keep the API secret server-side.

```dotenv
NODE_ENV=production
DATABASE_URL=postgres://allied_payload:URL_ENCODED_PASSWORD@127.0.0.1:5432/allied_site
PAYLOAD_SECRET=PASTE_THE_UNIQUE_RANDOM_SECRET_HERE
CLOUDINARY_CLOUD_NAME=YOUR_CLOUD_NAME
CLOUDINARY_API_KEY=YOUR_API_KEY
CLOUDINARY_API_SECRET=YOUR_API_SECRET
CLOUDINARY_FOLDER=allied-website/media
```

Restrict the file so only Administrators, SYSTEM, the website service identity, and the self-hosted GitHub Actions runner identity can read it. Replace the two account names below with the real Windows service identities; do not grant `Users` or `Everyone` access.

```powershell
$envFile = 'C:\DO NOT DELETE\Allied-web\config\production.env'
icacls $envFile /inheritance:r
icacls $envFile /grant:r `
  'SYSTEM:(F)' `
  'BUILTIN\Administrators:(F)' `
  'COMPUTER\WebsiteService:(R)' `
  'COMPUTER\GitHubRunner:(R)'

$backupDirectory = 'C:\DO NOT DELETE\Allied-web\backups\postgres'
icacls $backupDirectory /inheritance:r
icacls $backupDirectory /grant:r `
  'SYSTEM:(F)' `
  'BUILTIN\Administrators:(F)' `
  'COMPUTER\GitHubRunner:(M)'
```

The exact runner identity must be the account running the `Alliedproduction` self-hosted runner service. Keep this file out of Git, release folders, and CI artifacts. Do not grant `Users` or `Everyone` access. Do not use `NEXT_PUBLIC_` for any of these variables.

## 4. Configure both Blue and Green application services

Both slots must use the same `DATABASE_URL`, `PAYLOAD_SECRET`, Cloudinary credentials, and `CLOUDINARY_FOLDER`. Give each slot its existing distinct port and preserve the current service names, IIS routing, working directories, and controller behavior.

The Node process for each slot must load the protected environment file before `server.js`. With a direct Node service definition, the command shape is:

```text
node --env-file="C:\DO NOT DELETE\Allied-web\config\production.env" server.js
```

Set the slot-specific `PORT` in that service's environment (for example, the current Blue and Green ports). Do not put a shared `PORT` in `production.env`. If the existing service wrapper is PM2 or WinSW, apply the Node `--env-file` option in that wrapper's process definition and then restart Blue and Green during the planned release window. Verify each service can read the environment file before switching IIS traffic.

The local example `.env.example` is only for development. Do not copy it over the production file.

## 5. Apply the initial database migration and deploy

Before the first push containing the production migration workflow:

1. Confirm PostgreSQL is running and that `allied_payload` can connect to `allied_site` on `127.0.0.1:5432`.
2. Confirm the protected environment file contains all six variables shown above and is readable by the GitHub runner identity.
3. Confirm `pg_dump.exe` is available to that runner and that `C:\DO NOT DELETE\Allied-web\backups\postgres` has enough free space.
4. Push the application changes to `main` or use the existing manual workflow dispatch.

The CI job packages the Payload config, collections, Cloudinary adapter, migration files, and migration runner alongside the standalone app. On EC2, before it starts the Blue-Green controller, the runner:

1. Loads `production.env` without printing its values.
2. Creates a compressed custom-format database backup in the persistent backup directory.
3. Stops if `pg_dump` fails, produces an empty backup, or `pg_restore --list` cannot read the archive.
4. Runs `payload migrate` once against the shared database.
5. Stops before traffic switching if a migration fails.

This first migration creates the tables for a new, empty `allied_site` database. Do not run it against a database containing unrelated tables or manually created Payload tables. Check the GitHub Actions job log for successful backup and migration messages before considering the release complete.

## 6. Ongoing schema changes and CI/CD

Whenever a Payload collection changes:

1. Update the collection config and regenerate types with `npm run generate:types`.
2. Create and review a migration locally using `npm run migrate:create -- <short_name>`; commit both the generated `.ts` migration and updated `src/migrations/index.ts`.
3. Keep migrations backward-compatible with the currently live release while Blue-Green deployment is in progress. Prefer additive changes first; deploy code that uses new columns in a later release. Avoid dropping or renaming columns in the same rollout that first stops using them.
4. Push to `main`. CI builds the standalone app, transfers it to the incoming directory, takes a pre-migration backup, runs pending migrations once, and only then calls `AlliedWebsiteDeployment`.
5. If backup or migration fails, the workflow must fail before traffic switches. Investigate the error and preserve the backup and both releases.

Do not run migrations separately from Blue and Green. They share one PostgreSQL database, so a migration must run exactly once per deployment.

## 7. Backups and rollback

- The deployment workflow writes one `allied_site_before_migration_*.dump` file before each deployment migration. Backups are outside the release folders and are not automatically deleted.
- Monitor disk space and copy backups regularly to a separate protected device or storage account. A backup on the same EC2 volume does not protect against volume loss.
- Periodically verify a backup by restoring it into a separate test database with `pg_restore`; never test a restore over the live database.
- For an application-only failure after switching traffic, use the existing Blue-Green controller to switch back to the previous release. This is safe only when the applied migration remains compatible with that release.
- Do not automatically run `payload migrate:down` during rollback. A down migration can discard data and may not reverse a production change safely.
- If a migration is incompatible or data is damaged, stop writes, keep both releases, and restore the pre-migration dump into a separate database first. Validate it, then perform an explicitly planned maintenance-window recovery. Do not overwrite the live database until the restore and recovery plan are checked.

Uploaded images and PDFs remain in Cloudinary. PostgreSQL stores their Payload metadata; the EC2 release folders do not store uploaded media binaries.
