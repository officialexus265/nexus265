# Nexus265

Nexus265 is a Next.js application for a personal portfolio, website directory and project marketplace, with an administrator dashboard and visitor chat.

## Tech stack

- Next.js 15 App Router
- React 18 and TypeScript
- Prisma ORM and PostgreSQL
- NextAuth credentials authentication
- Cloudinary image storage
- Nodemailer contact notifications

## Local setup

```bash
npm install
cp .env.example .env.local
```

Set the required environment variables before starting the application:

- `DATABASE_URL`: PostgreSQL connection string
- `NEXTAUTH_SECRET`: strong random secret (at least 32 characters)
- `NEXTAUTH_URL`: canonical application URL
- `ADMIN_ACCESS_CODE`: private URL segment that reveals the admin login page (use a unique random value of at least 20 characters; never share it publicly)
- `ADMIN_EMAIL`: administrator email to create/update through the seed script
- `ADMIN_PASSWORD`: strong password (at least 16 characters); used only when the seed creates a new administrator

Apply the Prisma schema and seed the administrator:

```bash
npx prisma migrate deploy
npx prisma generate
npm run db:seed
npm run dev
```

Never commit `.env`, `.env.local`, production credentials, or downloaded service-account keys.

## Production database rollout

The production schema is managed with checked-in Prisma migrations. Vercel runs `scripts/migrate-production.mjs` automatically in the `prebuild` lifecycle for Production deployments only. The script baselines the pre-existing schema once, runs `prisma migrate deploy`, and then runs the idempotent administrator seed; Preview and local builds do not apply production migrations. Ensure the Vercel Production environment has the correct `DATABASE_URL` and `ADMIN_EMAIL` before deploying. `ADMIN_PASSWORD` is required only if the configured administrator account does not already exist. The seed promotes an existing administrator without changing that account’s password.

Before the first migration-enabled Production deployment, take a verified PostgreSQL backup and confirm that it can be restored. This migration is incremental from the existing application schema: it adds `User.role` with the default `user` (preserving existing users), and creates `ChatPresence` and `ApiRateLimit` plus its index. It does not drop or rewrite existing application tables. The production administrator is promoted by the deployment seed without resetting the existing password.

Do not use `prisma db push` or `--accept-data-loss` for production schema changes. For every future schema change, create and review a new migration with `prisma migrate dev`, commit the generated SQL, and let Production deployment apply it with `prisma migrate deploy`.

## Private administrator entry path

The public navbar does not expose a Login link. Set `ADMIN_ACCESS_CODE` in the Vercel Production environment (and locally in `.env.local`) to a unique random path segment. Visiting `https://your-domain.example/<ADMIN_ACCESS_CODE>` rewrites internally to the login page; visiting `/login` directly returns 404. The administrator must still authenticate with the existing email and password. The URL code is an obscurity layer, not a substitute for account authentication. Keep it private and rotate it by changing the environment variable.

Set this variable before deploying the private-login change. If it is absent, the login page remains inaccessible by URL.

## Optional services

Cloudinary uploads require:

- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`

Contact form email requires:

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM` (optional)
- `CONTACT_TO_EMAIL` (optional)

## Security notes

- The administrator role is stored in the database and checked server-side for privileged API operations.
- The administrator seed requires `ADMIN_PASSWORD` only when creating a new account; it does not reset an existing administrator password.
- Visitor chat message access is tied to an HttpOnly, SameSite cookie issued when a chat is created.
- Public clients cannot retrieve the administrator's active visitor session ID.
- Contact form submissions, chat creation/messages, pending questions and uploads are rate-limited using PostgreSQL.
- Uploads are restricted to image formats validated by file signatures; SVG and generic binary uploads are rejected.
- After schema changes, generate and review a Prisma migration, then apply it with `npx prisma migrate deploy`.

## Useful commands

```bash
npm run dev
npm run lint
npx tsc --noEmit
npm run build
npm run db:seed
```

