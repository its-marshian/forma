# Lathe sandbox agent

Runs inside every user sandbox (Daytona). The editor in the browser connects to it over
tRPC/WebSocket to read and write files, watch for changes, run terminals and commands, and
control tasks like the dev server. The Daytona API key never reaches the browser: the Lathe
server gives the editor only the agent URL and a per-sandbox token.

## Configuration

| Variable | Required | Default | Meaning |
|---|---|---|---|
| `LATHE_AGENT_TOKEN` | yes | — | Random secret (≥ 32 chars). Every procedure except `system.health` requires it. |
| `LATHE_WORKSPACE_DIR` | no | current directory | The project folder. All file paths are confined to it. |
| `LATHE_AGENT_PORT` | no | `8080` | Port to listen on (`0` picks a free port). |
| `LATHE_AGENT_PREFIX` | no | `/trpc` | tRPC endpoint path. |
| `LATHE_AGENT_TASKS` | no | `[{"id":"dev","name":"Dev server","command":"bun run dev"}]` | JSON array of tasks started at boot. A task with id `setup` is run by `Provider.setup()`. |

## Run

```bash
LATHE_AGENT_TOKEN=... LATHE_WORKSPACE_DIR=/home/daytona/app bun run src/index.ts
```

## Test

```bash
bun test
```

The tests start a real agent on a free port in a temporary folder and drive it through
`LatheAgentProvider` from `@onlook/code-provider`, the same client the editor uses.

## Preview proxy

`src/preview-proxy.ts` serves Daytona sandbox previews from our own domain so the editor iframe
never hits Daytona's "Preview URL Warning" page. Locally it runs with no setup:

```sh
bun run preview-proxy      # http://*.preview.localhost:4100
```

### Production

**On Cloudflare** (the current setup) this server is not used: a Worker in
[`deploy/cloudflare`](../../../deploy/cloudflare/README.md) does the same job at
`3000-<sandbox id>.latheai.tech`, one level up because Cloudflare's free certificate covers only one.
The steps below are for running the proxy yourself.

Previews use flat hosts, one label per preview, so a single wildcard certificate covers them:
`https://3000-<sandbox id>.preview.latheai.tech` → `https://3000-<sandbox id>.<Daytona preview domain>`.

Previews run users' code, so they live on **latheai.tech**, never under latheai.app: the browser
then treats them as a different site from the app, and the app's cookies (login, analytics) never
reach a sandbox.

1. Build and run the image (no dependencies, listens on 8080):
   `docker build -f Dockerfile.preview-proxy -t lathe-preview-proxy .`
2. Set on the proxy:
   - `PREVIEW_PROXY_HOST=preview.latheai.tech`
   - `PREVIEW_UPSTREAM_DOMAIN=` the domain in your Daytona preview URLs (e.g. `daytonaproxy01.net`)
3. DNS: a wildcard record `*.preview.latheai.tech` pointing at the proxy's load balancer.
4. TLS: a wildcard certificate for `*.preview.latheai.tech` on the load balancer, which must
   pass `Host` and `X-Forwarded-Proto` through and allow WebSocket upgrades (Next.js hot reload).
5. Set on the web app:
   - `NEXT_PUBLIC_PREVIEW_PROXY_URL=https://preview.latheai.tech`
   - `NEXT_PUBLIC_PREVIEW_UPSTREAM_DOMAIN=` the same value as `PREVIEW_UPSTREAM_DOMAIN`
6. Check: open a project; the canvas should load the page directly, with no warning page.

The proxy only forwards to Daytona preview hosts (`<port>-<id>.<domain containing "daytona">`),
so it cannot be used as an open proxy.
