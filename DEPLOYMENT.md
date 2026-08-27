# Explore Trails Ceylon — Itinerary Studio

Full guide: run locally, push to GitHub, deploy on Cloudflare Workers, and use Supabase for data/auth/storage.

---

## 1. Tech stack

- TanStack Start v1 (React 19, SSR) + Vite 7
- Tailwind CSS v4 (`src/styles.css`)
- Supabase (Postgres + Auth + Storage)
- Deploy target: Cloudflare Workers (the build already targets the Worker runtime)

---

## 2. Run locally

```sh
npm i          # or: bun install
npm run dev    # http://localhost:8080
```

Environment variables live in `.env` (already present):

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
VITE_SUPABASE_PROJECT_ID=...
```

`VITE_*` values are public by design (they are protected by Row Level Security).
Never put the service-role key in a `VITE_*` variable.

---

## 3. Push to GitHub

```sh
git init
git add .
git commit -m "Itinerary Studio"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

`.env` is committed only if you want it; safest is:

```sh
echo ".env" >> .gitignore
```

and set the variables in Cloudflare instead (see step 5).

---

## 4. Supabase setup

If you use a fresh Supabase project instead of the current one:

1. Create a project at supabase.com → copy **Project URL** and the **publishable/anon key**.
2. Run the SQL in `supabase/migrations/*.sql` in order (SQL Editor → paste → Run).
   These create `itineraries` and `day_library` with grants + RLS.
3. Auth → Providers: enable **Email**. Enable **Google** if you want social login and add
   your production URL to the redirect list.
4. Auth → URL Configuration:
   - Site URL: `https://<your-domain>`
   - Redirect URLs: `https://<your-domain>/**`, `http://localhost:8080/**`
5. Update `.env` (local) and Cloudflare variables (production) with the new URL/key.

### Rules to keep data safe
- Every new table: `GRANT` to `authenticated`, then `ENABLE ROW LEVEL SECURITY`, then policies
  scoped to `auth.uid() = user_id`.
- Storage buckets: keep private and use signed URLs unless assets are meant to be public.

### Adding more Supabase features later
- **Storage (e.g. hotel photos, PDF archive):** create a bucket, then upload from the client with
  `supabase.storage.from('bucket').upload(path, file)`.
- **New tables:** add a migration file under `supabase/migrations/`, follow the grant/RLS pattern,
  and regenerate types if you use them.
- **Server-side logic:** use TanStack `createServerFn` in `src/lib/*.functions.ts` (runs on the
  Worker). Webhooks/public endpoints go in `src/routes/api/public/*`.

---

## 5. Deploy on Cloudflare

### Option A — Workers (recommended, supports SSR)

1. Build once locally to confirm: `npm run build`
2. In Cloudflare dashboard: **Workers & Pages → Create → Import a repository** and pick your repo.
3. Build settings:
   - Build command: `npm run build`
   - Deploy command / framework preset: Workers (TanStack Start output)
   - Output directory: `dist` (Cloudflare's preset detects `.output`/`dist` automatically)
4. Add environment variables (Settings → Variables) for **Production and Preview**:
   ```
   VITE_SUPABASE_URL
   VITE_SUPABASE_PUBLISHABLE_KEY
   VITE_SUPABASE_PROJECT_ID
   ```
   Add any secret keys as **Secrets**, never as plain text.
5. Save & Deploy. Every push to `main` redeploys.

### CLI alternative

```sh
npm i -D wrangler
npx wrangler login
npm run build
npx wrangler deploy
```

### Custom domain
Workers → your worker → **Settings → Domains & Routes → Add custom domain**.
Then update Supabase Site URL / Redirect URLs to that domain.

---

## 6. Runtime constraints (important)

The server side runs on Cloudflare Workers, not Node:

- Safe: `fetch`, `crypto`, `Buffer`, `path`, `stream`, `zlib`
- Not available: `child_process`, `sharp`, `canvas`, `puppeteer`, file watching, native addons
- Read `process.env.X` **inside** a server function handler, not at module scope
- Client code reads `import.meta.env.VITE_*`

Printing (itinerary, invoice, welcome sign) is browser-side `window.print()` — no server PDF
library needed, so nothing here conflicts with the Worker runtime.

---

## 7. Post-deploy checklist

- [ ] Sign up / sign in works on the deployed domain
- [ ] Creating an itinerary persists after reload (Supabase write OK)
- [ ] Day Library add/edit/delete persists
- [ ] Print previews (Itinerary / Invoice / Welcome Sign) render at A4
- [ ] Supabase RLS: a second account cannot see the first account's rows
