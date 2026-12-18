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
- PWA with Web Push alerts

## Accounts

Email and password accounts are optional. Without an account, a household is
identified by the HTTP-only `ampcap_household` cookie. Signing up attaches the
browser's existing household to the new account. Sessions use an opaque random
token stored as a SHA-256 hash in the `Session` table and delivered in the
HTTP-only `ampcap_session` cookie for 30 days. Passwords are hashed with bcrypt
(cost 12) through `bcryptjs`.

## Local setup

```bash
npm install
cp .env.example .env
npx web-push generate-vapid-keys
npm run db:push
npm run dev
```

Add the generated public key, private key, and a `mailto:` subject to `.env` as
`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT`.

Open http://localhost:3000.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run db:push` | Sync `prisma/schema.prisma` to the Postgres database in `DATABASE_URL` |
| `npm run db:generate` | Regenerate Prisma Client into `app/generated/prisma` |
| `npm run db:studio` | Open Prisma Studio |

## Design system

Dark-only "Circuit" theme: black / off-white / grey base with a single warm
red accent (`--current`). Tokens live in `app/globals.css` as CSS custom
properties on `:root` and are exposed to Tailwind as `amp-*` color utilities
(`bg-amp-black`, `text-amp-current`, `border-amp-line`, ...). Type is
Big Shoulders (display, uppercase) and Archivo (body), both self-hosted via
`next/font/google`.
