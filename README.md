# ampCAP

Household electricity consumption tracker for Pakistani homes. List the
appliances you own with their wattage and typical daily hours of use, and
ampCAP forecasts monthly consumption in kWh against Pakistan's 200-unit
protected / non-protected tariff threshold, plus any custom thresholds you
set.

## Stack

- Next.js 16 (App Router, Turbopack) + TypeScript
- Tailwind CSS v4
- Prisma 7 + PostgreSQL (one Neon database shared by local dev and production)
- Auth.js v5 (`next-auth`) with Google sign-in and the Prisma adapter
- PWA with Web Push alerts

## Accounts

Accounts are optional and use Google sign-in through Auth.js. Without an
account, a household is identified by the HTTP-only `ampcap_household` cookie.
The first Google sign-in attaches the browser's existing anonymous household
to the new user; later sign-ins resolve the household stored on that user.
Account-owned households can only be reached through an active Auth.js session.

Auth.js stores users, Google account links, database sessions, and verification
tokens in the `User`, `Account`, `Session`, and `VerificationToken` tables.
Each user has one required, unique `householdId`.

## Local setup

```bash
npm install
cp .env.example .env.local
npx web-push generate-vapid-keys
npm run db:migrate
npm run dev
```

Add values to `.env.local` (gitignored; never commit real secrets):

- `DATABASE_URL`: Postgres connection string.
- `AUTH_SECRET`: random secret generated with `npx auth secret`.
- `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`: from a Google Cloud OAuth 2.0
  Web application client.
- `AUTH_URL`: `http://localhost:3000` for local development.
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT`:
  the generated Web Push keys and a `mailto:` subject.

For the Google OAuth client, add the authorized redirect URI
`http://localhost:3000/api/auth/callback/google`. Open
http://localhost:3000.

## Vercel settings

Set these environment variables for the Vercel project (Production and
Preview as needed):

- `DATABASE_URL`
- `AUTH_SECRET`
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `AUTH_URL`: the deployed origin, for example `https://your-app.vercel.app`
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT`

In Google Cloud Console, add `https://your-app.vercel.app/api/auth/callback/google`
as an authorized redirect URI for the same OAuth client. Run
`npm run db:migrate:deploy` against the production database before deploying.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest suite |
| `npm run db:push` | Sync `prisma/schema.prisma` to the Postgres database in `DATABASE_URL` |
| `npm run db:migrate` | Create and apply a development migration |
| `npm run db:migrate:deploy` | Apply committed migrations to the configured database |
| `npm run db:generate` | Regenerate Prisma Client into `app/generated/prisma` |
| `npm run db:studio` | Open Prisma Studio |

## Design system

Dark-only "Circuit" theme: black / off-white / grey base with a single warm
red accent (`--current`). Tokens live in `app/globals.css` as CSS custom
properties on `:root` and are exposed to Tailwind as `amp-*` color utilities
(`bg-amp-black`, `text-amp-current`, `border-amp-line`, ...). Type is
Big Shoulders (display, uppercase) and Archivo (body), both self-hosted via
`next/font/google`.
