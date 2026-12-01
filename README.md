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
- `ADMIN_PASSWORD`: administrator password (at least 16 characters)

Apply the Prisma schema and seed the administrator:

```bash
npx prisma db push
npx prisma generate
npm run db:seed
npm run dev
```

Never commit `.env`, `.env.local`, production credentials, or downloaded service-account keys.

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
- The administrator seed requires `ADMIN_PASSWORD`; there is no built-in default password.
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
