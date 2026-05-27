# cmam-compile

Ownership: core.

This service owns document compilation orchestration. Business code must depend on the `CompileBackend` interface from `cmam-plugin-api`; it must not spawn compiler processes directly.

Prompt 3c documents the plugin boundary through `describeCompileBackend()`. The callable `run()` and `cancel()` methods remain service-internal extensions in `services/cmam-compile`; `cmam-editor-web` only talks to its compile gateway and never imports process-spawning code.

Prompt 3b Step 3/4 adds the P0 compile boundary and local process backend. Prompt 7a wires the Docker backend to the local Docker CLI and the `cmam-tex:dev` image without changing application use cases.

## P0 environment

- `CMAM_COMPILE_BACKEND=local|docker`, default `local`.
- `CMAM_COMPILE_WORKSPACE_DIR`, default `data/cmam-compile/workspaces`.
- `CMAM_COMPILE_ARTIFACT_DIR`, default `data/cmam-compile/artifacts`.
- `CMAM_COMPILE_TIMEOUT_MS`, default `60000`.
- `CMAM_COMPILE_ENGINES`, default `pdflatex xelatex tectonic`.
- `CMAM_COMPILE_TEX_BIN_DIR`, optional directory containing local `pdflatex`, `xelatex`, or `tectonic`.
- `CMAM_COMPILE_DOCKER_IMAGE`, default `cmam-tex:dev`.
- `CMAM_COMPILE_DOCKER_PLATFORM`, default `linux/amd64`.
- `CMAM_COMPILE_DOCKER_NETWORK`, default `none`.
- `CMAM_COMPILE_DOCKER_MEMORY`, optional Docker `--memory` value such as `1g`.
- `CMAM_COMPILE_DOCKER_CPUS`, optional Docker `--cpus` value such as `2`.
- `CMAM_COMPILE_DOCKER_WORKDIR`, default `/work`.

`CMAM_COMPILE_BACKEND=local` points at TeX binaries installed on the host or a custom `CMAM_COMPILE_TEX_BIN_DIR`.

`CMAM_COMPILE_BACKEND=docker` runs one Docker container per compile job through `spawn("docker", args, { shell: false })`. It mounts the prepared workspace read-only at `CMAM_COMPILE_DOCKER_WORKDIR`, mounts the job output directory at `/out`, disables networking by default, and writes `output.pdf`, `output.log`, `output.stdout`, and `output.stderr` for the existing artifact repository.

Tectonic remains unsupported in the Docker backend until the image includes it; requests return `CMAM_COMPILE_ENGINE_UNSUPPORTED`.

## Docker backend run

```sh
cd ~/dev/cmam-editor
CMAM_COMPILE_BACKEND=docker \
CMAM_COMPILE_DOCKER_IMAGE=cmam-tex:dev \
CMAM_COMPILE_DOCKER_PLATFORM=linux/amd64 \
pnpm dev:server
```

## Acceptance

- `pnpm --filter @cmam-editor/cmam-compile test`
- `pnpm --filter @cmam-editor/cmam-compile build`
- `CMAM_COMPILE_BACKEND=docker CMAM_COMPILE_DOCKER_IMAGE=cmam-tex:dev pnpm dev:server`
- Run the naming-residue scan for the two legacy source brand strings under `services/cmam-compile`, excluding `*.migration.md`; it should return 0 matches.

Step 5+7 remain: behavior baseline verify, vitest, build tsc, and shadow diff report archival.

## Web Gateway Contract

P0 keeps `cmam-editor-web` on `StubCmamCompileGateway`. P1 will let
`HttpCmamCompileGateway` call this service through `CMAM_COMPILE_HTTP_BASE_URL`
without changing web application use cases.

`POST /v1/papers/{paperId}/compile-jobs` accepts the CMAM compile request body:

- `teamId`, `requestedBy`, `rootDocumentId`
- `engine`: `pdflatex | xelatex | tectonic`
- `timeoutMs`
- `files[]`: `{ path, content, contentSha256? }`
- `idempotencyKey?`

Responses return `{ job }`, where `job` matches `serializeCmamCompileJob`:

- `jobId`, `paperId`, `teamId`, `requestedBy`, `rootDocumentId`, `engine`
- `status`: `queued | running | success | failed | cancelled | timed_out`
- `requestedAt`, optional `startedAt`, optional `finishedAt`
- optional `errorSummary`, optional `logSummary`
- `artifacts[]`: `artifactName`, `mediaType`, `downloadPath`, `sizeBytes`, `sha256`

`cmam-editor-web` treats `engine`, `startedAt`, `logSummary`, `sizeBytes`, and
`sha256` as optional so the P0 stub and future HTTP bridge can coexist. The real
HTTP gateway is intentionally still `CMAM_NOT_IMPLEMENTED_HTTP_COMPILE_GATEWAY`.
