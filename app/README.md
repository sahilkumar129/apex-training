# Apex app

Installable, offline-first training app. How it works: [../docs/apex-design.md](../docs/apex-design.md).

```bash
pnpm install
```

```bash
pnpm dev
```

Without Supabase settings the app keeps everything on the device and has no sign-in. To sync, copy `.env.example` to `.env` and fill it in.

- `pnpm test` runs the tests.
- `pnpm build` type-checks, builds, and checks the manifest and design tokens.

## Deploy

Vercel, with `app/` as the project root. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The weekly backup (`api/export-weekly.ts`) also needs `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET`, and `EXPORT_BUCKET=backups` to keep the files in private Supabase storage. Settings → Restore from a file reads them.

Database: run `supabase db push` from the repository root. The app uses one table, `records`.
