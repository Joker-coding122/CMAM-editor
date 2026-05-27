# cmam-editor-server

P0 HTTP service for `cmam-editor`. It mounts the `cmam-editor-web` controllers and uses the local in-process `cmam-compile` gateway by default.

## Environment

| Variable | Default | Description |
| --- | --- | --- |
| `CMAM_SERVER_PORT` | `4000` | HTTP port |
| `CMAM_SERVER_HOST` | `127.0.0.1` | Bind host |
| `CMAM_ALLOWED_ORIGINS` | `http://localhost:3000,http://localhost:5173` | CORS allowlist |
| `CMAM_COMPILE_GATEWAY` | `local` | `local` or `http` |
| `CMAM_COMPILE_BACKEND` | `local` | In-process backend: `local` or `docker` |
| `CMAM_COMPILE_HTTP_BASE_URL` | | Required for HTTP compile gateway |
| `CMAM_COMPILE_TEX_BIN_DIR` | | Optional TeX binary directory |
| `CMAM_COMPILE_DOCKER_IMAGE` | `cmam-tex:dev` | Docker compile image |
| `CMAM_COMPILE_DOCKER_PLATFORM` | `linux/amd64` | Docker platform override |
| `CMAM_COMPILE_DOCKER_NETWORK` | `none` | Docker network mode |
| `CMAM_COMPILE_DOCKER_MEMORY` | | Optional Docker memory limit |
| `CMAM_COMPILE_DOCKER_CPUS` | | Optional Docker CPU limit |
| `CMAM_EXPOSE_COMPILE_HTTP` | `false` | Reserved debug switch |

## Run

```sh
pnpm install
pnpm dev:server
```

Run with the Docker compile backend:

```sh
cd ~/dev/cmam-editor
CMAM_COMPILE_BACKEND=docker \
CMAM_COMPILE_DOCKER_IMAGE=cmam-tex:dev \
CMAM_COMPILE_DOCKER_PLATFORM=linux/amd64 \
pnpm dev:server
```

Three-terminal `/writer` integration:

```sh
# T1
cd ~/dev/cmam-editor
CMAM_COMPILE_BACKEND=docker CMAM_COMPILE_DOCKER_IMAGE=cmam-tex:dev pnpm dev:server

# T2
cd ~/dev/cmam-editor
VITE_CMAM_ALLOWED_PARENT_ORIGINS=http://localhost:3000 pnpm dev:shell

# T3
cd ~/dev/CMAMSys-Frontend
pnpm dev
```

## Curl

From repo root, build the protocol package once, then generate a dev token:

```sh
pnpm --filter @cmam-editor/cmam-embed-protocol build
export TOKEN=$(node scripts/cmam-dev-token.mjs u1 t1 Dev)
```

(`pnpm -s dev:token u1 t1 Dev` also works; plain `pnpm dev:token` prints script banners into `$TOKEN`.)

Smoke test (run in a second terminal while `pnpm dev:server` is up):

```sh
curl -s http://127.0.0.1:4000/api/cmam/health

curl -s -H "Authorization: Bearer $TOKEN" http://127.0.0.1:4000/api/cmam/templates | jq 'length'

PAPER=$(curl -s -X POST http://127.0.0.1:4000/api/cmam/papers \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"CUMCM Test","templateId":"cmam-template-cumcm"}' | jq -r '.project.paperId')

curl -s -H "Authorization: Bearer $TOKEN" \
  "http://127.0.0.1:4000/api/cmam/papers/$PAPER/documents/main.tex/content" | jq '.documentContent.content' | head

curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  "http://127.0.0.1:4000/api/cmam/papers/$PAPER/compile-jobs" \
  -d '{}' | jq '.job | {jobId, status, logSummary}'
```

Do not paste inline `# comments` on the same line as `jq` — zsh treats `#` as a comment and breaks the pipeline.

On macOS without TeX installed, local compile requests can return a `failed` job. Set `CMAM_COMPILE_BACKEND=docker` to use `cmam-tex:dev`; failures should then be LaTeX errors in `output.log`, not `spawn xelatex ENOENT`.
