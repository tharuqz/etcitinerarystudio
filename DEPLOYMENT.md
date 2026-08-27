# ETTC Itinerary Studio — self-hosted deployment guide

Stack: TanStack Start v1 (React 19, SSR) + Vite + Tailwind v4 + Supabase.
Target: Cloudflare Workers. No Lovable services are used or required.

---

## 1. Local setup

```sh
npm i            # or bun install
cp .env.example .env
npm run dev      # http://localhost:8080
```

Fill `.env` with YOUR Supabase project values (Supabase dashboard → Project Settings → API):

```
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<anon / publishable key>
VITE_SUPABASE_PROJECT_ID=<ref>
SUPABASE_URL=https://<ref>.supabase.co
SUPABASE_PUBLISHABLE_KEY=<anon / publishable key>
```

`VITE_*` values are public by design (protected by Row Level Security).
Never put the service-role key in a `VITE_*` variable.

---

## 2. Your Supabase project

Apply the schema from `supabase/migrations/` (they run in filename order):

```sh
npx supabase link --project-ref <your-ref>
npx supabase db push
```

Or paste each migration file into the Supabase SQL editor, oldest first.
`supabase/config.toml` still lists the old project ref — update it to yours.

Auth: in Supabase → Authentication → URL Configuration, set Site URL and
Redirect URLs to your Cloudflare domain (and `http://localhost:8080` for dev).

---

## 3. GitHub

```sh
git init && git add . && git commit -m "Itinerary Studio"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

`.env` is gitignored. `.env.example` is committed as the template.

---

## 4. Deploy to Cloudflare Workers

The build already targets the Worker runtime (`nitro` preset `cloudflare_module`).

```sh
npx wrangler login
npm run deploy        # = vite build && wrangler deploy
```

Edit `wrangler.toml` first:
- `name` — your worker name
- `[vars]` — your Supabase URL + publishable key

Important: `VITE_*` variables are inlined at **build** time. If you build in
Cloudflare CI (Workers Builds / Pages) instead of locally, add
`VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as **build**
environment variables too — otherwise the browser bundle ships without them
and every page throws "Missing Supabase environment variable(s)".

Runtime-only secrets:

```sh
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

Build output: `.output/public` (static assets) + `.output/server` (worker).

---

## 5. Troubleshooting

- **"Missing Supabase environment variable(s)"** — the vars weren't present at
  build time. Set them, rebuild, redeploy (a cached build will keep failing).
- **401 / RLS errors** — the migrations' policies expect an authenticated user;
  sign in first, or check the policies in the Supabase dashboard.
- **Auth redirect loops** — Site URL / Redirect URLs not set for your domain.
