# Allied Enterprises Website

Company website for Allied Enterprises WLL (Doha, Qatar) — Next.js + Payload CMS 3 + PostgreSQL.

## Local development

1. `cp .env.example .env` and set `DATABASE_URL` (PostgreSQL) and `PAYLOAD_SECRET`
2. `npm install`
3. `npm run dev` → site at http://localhost:3000, admin at http://localhost:3000/admin

After changing any Payload collection/global, run `npm run generate:types`.

## Production Payload deployment

The Windows EC2 setup, protected environment file, PostgreSQL migrations, Blue-Green rollout, backup, and rollback steps are documented in [Production Payload setup](docs/production-payload-setup.md). Production CI backs up PostgreSQL and applies migrations once before invoking the existing Blue-Green controller. Uploaded media remains in Cloudinary, outside the release folders.

## Production

Built as a standalone Next.js artifact on CI and deployed to the Windows server by the existing Blue-Green controller behind IIS. Each slot uses its own port; both load the shared production Payload and Cloudinary settings.

```
npm run build
npm run start -- -p 3002
```

Image resizing in production needs sharp's Windows DLLs in the standalone build (see `outputFileTracingIncludes` in `next.config.ts`).
