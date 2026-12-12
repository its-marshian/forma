# Lathe on Cloudflare

| Address | What answers | Files |
|---|---|---|
| `latheai.app` | A Worker in front of one container running the Next.js app | `app/`, `../../Dockerfile` |
| `3000-<sandbox>.latheai.tech` | A Worker that forwards to the Daytona preview | `previews/` |

The database and sign-in stay on Supabase; sandboxes stay on Daytona.

GitHub builds and deploys: its runners have Docker, which the app image needs. No Docker is needed
on your computer.

## One-time setup

### 1. Cloudflare

1. Turn on the **Workers Paid** plan ($5 a month; containers need it).
2. Add both domains, `latheai.app` and `latheai.tech`, to the account, and point each domain's
   nameservers at Cloudflare where you bought it.
3. In `latheai.tech` → DNS, add: type `AAAA`, name `*`, content `100::`, **Proxied** (orange
   cloud). This makes every preview address reach the Worker.
4. Create an API token from the **Edit Cloudflare Workers** template, and copy your account ID.

`latheai.app` needs no DNS record by hand: deploying adds it. If a record for `latheai.app` or
`www` already exists, delete it first.

### 2. GitHub (repository → Settings → Secrets and variables → Actions)

- **Secrets:** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
- **Variables:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (both are in
  `apps/web/client/.env`). Optional: `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`.

### 3. First deploy

```powershell
git push origin HEAD:deploy
```

### 4. Secrets for the running app

```powershell
wrangler login
```

```powershell
bun deploy/cloudflare/secrets.ts
```

That lists what would be sent. Check the list, then:

```powershell
bun deploy/cloudflare/secrets.ts --upload
```

The next request restarts the container with them. A secret that is not in `.env` can be added with
`wrangler secret put NAME --config deploy/cloudflare/app/wrangler.jsonc`.

Invite emails need `RESEND_API_KEY`; the waitlist form needs `N8N_LANDING_FORM_URL` and its header.

### 5. Supabase (Authentication → URL Configuration)

- Site URL: `https://latheai.app`
- Redirect URLs: add `https://latheai.app/**`

Google or GitHub sign-in providers need no change on their side: they return to Supabase.

### 6. Database

The hosted database needs the current tables, from your computer:

```powershell
bun run db:push
```

Read what it says it will change before accepting.

## Check after deploying

1. `https://latheai.app` loads (the first request after a quiet spell takes several seconds; the
   very first deploy can take a few minutes to become ready).
2. Sign in.
3. Open a project: the canvas shows the page with no Daytona warning, and edits appear.
4. Ask the AI for a small change and let the answer finish.

## Running costs

- The app container is `standard-1` (4 GiB). It sleeps after 20 quiet minutes
  (`SLEEP_AFTER_MS` in `app/worker.ts`).
- To spend less, change `instance` in `app/worker.ts` to `basic` (1 GiB) and check it stays stable.
- Set a billing notification in Cloudflare (Notifications → Billing usage).

## Deploying again

Push to `deploy` again. A running container is replaced on the next request, so anything in flight
at that moment, such as an AI answer, is cut off: deploy when it is quiet.
