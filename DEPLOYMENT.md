# ETTC Itinerary Studio — self-hosted deployment guide

Stack: TanStack Start v1 (React 19, SSR) + Vite + Tailwind v4 + Supabase.
Target: Cloudflare Workers. No Lovable services are used or required.

---

## 1. Local setup

```sh
npm i            # or bun install
npm run dev      # http://localhost:8080
```

Open `src/integrations/supabase/config.ts` and replace the two placeholders with
YOUR Supabase project values (Supabase dashboard → Project Settings → API):

```ts
const SUPABASE_URL = 'https://<your-ref>.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = '<your anon or publishable key>';
```

These two values are public by design and protected by Row Level Security.
Commit this file to GitHub. Never put the service-role key in it.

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

`.env` files are gitignored. Public browser configuration is committed in
`src/integrations/supabase/config.ts` so it survives every deployment.

---

## 4. Deploy to Cloudflare Workers

The build already targets the Worker runtime (`nitro` preset `cloudflare_module`).

```sh
npx wrangler login
npm run deploy        # = vite build && wrangler deploy
```

Edit the `name` in `wrangler.toml` if needed. Do not add placeholder Supabase
values to its `[vars]` section: `wrangler deploy` replaces dashboard variables
with values from that file.

The public Supabase configuration is compiled from the committed TypeScript
file into both browser and server bundles. It does not depend on Cloudflare
environment variables, so it cannot disappear after deployment.

Runtime-only secrets:

```sh
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

Build output: `.output/public` (static assets) + `.output/server` (worker).

---

## 5. Troubleshooting

- **"Supabase is not configured"** — replace both placeholders in
  `src/integrations/supabase/config.ts`, commit, and redeploy with cache cleared.
- **401 / RLS errors** — the migrations' policies expect an authenticated user;
  sign in first, or check the policies in the Supabase dashboard.
- **Auth redirect loops** — Site URL / Redirect URLs not set for your domain.
