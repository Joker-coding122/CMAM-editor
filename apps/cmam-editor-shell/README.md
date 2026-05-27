# cmam-editor-shell

Ownership: core.

`@cmam-editor/cmam-editor-shell` is the browser-facing LaTeX editor MVP for Prompt 6.2-ui. It is a thin self-built React shell over `cmam-editor-server` APIs and the shared `@cmam-editor/cmam-embed-protocol` iframe contract.

## Environment

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_CMAM_API_URL` | `http://127.0.0.1:4000` | Prompt 6.2-server base URL |
| `VITE_CMAM_ALLOWED_PARENT_ORIGINS` | `http://localhost:3000` | Comma-separated parent origins allowed to send `cmam:init` |

## Run

Use two terminals from the repository root:

```sh
pnpm dev:server
pnpm dev:shell
```

Standalone examples:

```text
http://localhost:5173/standalone?templateId=cmam-template-cumcm
http://localhost:5173/standalone?paperId=<paperId>&userId=u1&teamId=t1&displayName=Dev
```

## Embed Integration

`/embed` waits for a parent `cmam:init` message, checks `event.origin` against `VITE_CMAM_ALLOWED_PARENT_ORIGINS`, applies the token as the API Bearer token, opens or creates the paper, then replies to the same origin with:

- `cmam:ready`
- `cmam:context-applied`
- `cmam:error` on failure

Replies use `event.origin` as `targetOrigin`.

## Compile Notes

The shell only calls `POST /api/cmam/papers/:paperId/compile-jobs`; it never spawns TeX or Docker. On macOS or dev machines without TeX installed, compile can return `failed`. That is expected in P0, and the UI should switch to the Log tab with `output.log`, `job.logSummary`, or a friendly failure message.

## Acceptance

```sh
pnpm install
pnpm --filter @cmam-editor/cmam-editor-shell test
pnpm --filter @cmam-editor/cmam-editor-shell build
```
