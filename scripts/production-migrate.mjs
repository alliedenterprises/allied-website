import { spawnSync } from 'node:child_process'
import { mkdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const releaseDir = path.resolve(scriptDir, '..')
const args = process.argv.slice(2)
const backupDirArg = args[args.indexOf('--backup-dir') + 1]

if (!backupDirArg) {
  throw new Error('Usage: node production-migrate.mjs --backup-dir <persistent-backup-directory>')
}

const backupDir = path.resolve(backupDirArg)
const relativeBackupPath = path.relative(releaseDir, backupDir)
if (!relativeBackupPath || (!relativeBackupPath.startsWith('..') && !path.isAbsolute(relativeBackupPath))) {
  throw new Error('The PostgreSQL backup directory must be outside the release directory.')
}

const databaseURL = process.env.DATABASE_URL
if (!databaseURL) throw new Error('DATABASE_URL is required to back up and migrate production.')

let database
try {
  database = new URL(databaseURL)
} catch {
  throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.')
}
if (!['postgres:', 'postgresql:'].includes(database.protocol)) {
  throw new Error('DATABASE_URL must use the postgres:// or postgresql:// scheme.')
}
if (!database.hostname || !database.username || !database.password || database.pathname.length < 2) {
  throw new Error('DATABASE_URL must include a host, username, password, and database name.')
}

if (
  !process.env.PAYLOAD_SECRET ||
  process.env.PAYLOAD_SECRET.trim().length < 32 ||
  process.env.PAYLOAD_SECRET.toLowerCase().startsWith('replace_')
) {
  throw new Error('PAYLOAD_SECRET must be a private random value of at least 32 characters.')
}

for (const name of ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET']) {
  if (
    !process.env[name]?.trim() ||
    process.env[name].startsWith('YOUR_') ||
    process.env[name].toLowerCase().startsWith('replace_')
  ) {
    throw new Error(`${name} must be set in the protected production environment file.`)
  }
}

mkdirSync(backupDir, { recursive: true })
const timestamp = new Date().toISOString().replaceAll(':', '-').replaceAll('.', '-')
const backupFile = path.join(backupDir, `allied_site_before_migration_${timestamp}.dump`)
const databaseName = decodeURIComponent(database.pathname.slice(1))
const databaseUser = decodeURIComponent(database.username)
const postgresEnv = {
  ...process.env,
  PGPASSWORD: decodeURIComponent(database.password),
  PGAPPNAME: 'allied-website-production-backup',
}

console.info(`Creating PostgreSQL backup: ${backupFile}`)
const backup = spawnSync(
  'pg_dump',
  [
    '--format=custom',
    '--no-owner',
    '--no-acl',
    '--no-password',
    '--host',
    database.hostname,
    '--port',
    database.port || '5432',
    '--username',
    databaseUser,
    '--dbname',
    databaseName,
    '--file',
    backupFile,
  ],
  { env: postgresEnv, stdio: 'inherit', windowsHide: true },
)
if (backup.error) throw backup.error
if (backup.status !== 0) throw new Error(`pg_dump failed with exit code ${backup.status}. No migration was run.`)
if (statSync(backupFile).size === 0) throw new Error('The PostgreSQL backup is empty. No migration was run.')

const verifyBackup = spawnSync('pg_restore', ['--list', backupFile], {
  env: postgresEnv,
  stdio: 'ignore',
  windowsHide: true,
})
if (verifyBackup.error) throw verifyBackup.error
if (verifyBackup.status !== 0) {
  throw new Error(`pg_restore could not read the backup. No migration was run. Backup: ${backupFile}`)
}

const payloadCLI = path.join(releaseDir, 'node_modules', 'payload', 'bin.js')
const migration = spawnSync(process.execPath, [payloadCLI, 'migrate'], {
  cwd: releaseDir,
  env: { ...process.env, NODE_ENV: 'production' },
  stdio: 'inherit',
  windowsHide: true,
})
if (migration.error) throw migration.error
if (migration.status !== 0) {
  throw new Error(`Payload migrations failed with exit code ${migration.status}. Backup: ${backupFile}`)
}

console.info(`Payload migrations completed. Backup retained at: ${backupFile}`)
