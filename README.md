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
- `ADMIN_EMAIL`: administrator email to create/update through the seed script
- `ADMIN_PASSWORD`: strong password (at least 16 characters); used only when the seed creates a new administrator

Apply the Prisma schema and seed the administrator:

```bash
npx prisma db push
npx prisma generate
npm run db:seed
npm run dev
```

Never commit `.env`, `.env.local`, production credentials, or downloaded service-account keys.

## Production database rollout

The repository currently manages its Prisma schema with `prisma db push`; it does not contain a Prisma migration history. Treat the first production rollout of the security schema as an explicit database change:

1. Take a verified PostgreSQL backup and confirm that it can be restored before changing the production database.
2. Set `ADMIN_EMAIL` to the email address of the existing administrator account. Set `ADMIN_PASSWORD` to a strong value of at least 16 characters; it is required by the seed command but will **not** replace the password of an existing account.
3. Apply the schema with `npx prisma db push` against the production database. Do not add `--accept-data-loss`; stop and review any destructive-change warning instead of forcing it.
4. Run `npm run db:seed`. This promotes the configured existing account to the administrator role while preserving its current password. If the account does not exist, the seed creates it using `ADMIN_PASSWORD`.
5. Verify that the existing administrator can sign in and that existing websites, settings, and chat records remain present before switching application traffic to the new release.

The current schema change adds the administrator role column and the `ChatPresence` and `ApiRateLimit` tables. Apply the database update before deploying application code that expects those schema objects. Do not run the seed against production with a different `ADMIN_EMAIL` unless you intentionally want to create/promote that account.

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
- The administrator seed requires `ADMIN_PASSWORD` when creating a new account; there is no built-in default password.
- Visitor chat message access is tied to an HttpOnly, SameSite cookie issued when a chat is created.
- Public clients cannot retrieve the administrator's active visitor session ID.
- Contact form submissions, chat creation/messages, pending questions and uploads are rate-limited using PostgreSQL.
- Uploads are restricted to image formats validated by file signatures; SVG and generic binary uploads are rejected.
- After schema changes, apply the schema to the target database with `npx prisma db push` and regenerate the Prisma client.

## Useful commands

```bash
npm run dev
npm run lint
npx tsc --noEmit
npm run build
npm run db:push
npm run db:seed
```

Security hardening and dependency verification are being completed on `security/phase-1`. Do not deploy or merge this branch until the final review and explicit release approval.
