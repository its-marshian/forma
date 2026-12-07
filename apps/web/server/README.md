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
