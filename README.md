# cmam-editor

`cmam-editor` is the standalone LaTeX paper editing subsystem for CMAMSys. It provides a TypeScript service layer, a small HTTP server, a React editor shell, contest-oriented paper templates, and a replaceable compile backend.

The repository is intentionally separated from `CMAMSys-Frontend`: the frontend embeds the editor through an iframe protocol, while this project owns document storage, template loading, compile orchestration, and PDF artifact delivery.

## Current Capabilities

- Create paper projects from blank, MCM, ICM, CUMCM, and school templates.
- Open a paper workspace with project metadata, file tree, branding, assets, and root document information.
- Edit and save LaTeX document content from the browser shell.
- Request compile jobs through `cmam-editor-server`.
- Compile with either a local TeX command or the Docker-based `cmam-tex:dev` backend.
- Preview generated PDFs in the editor shell when compilation succeeds.
- Embed the shell in CMAMSys through a versioned `postMessage` protocol.

## Repository Layout

```text
apps/
  cmam-editor-server/   # HTTP API service on /api/cmam/*
  cmam-editor-shell/    # Vite + React LaTeX editor UI
packages/
  cmam-embed-protocol/  # iframe message protocol and dev token helpers
  cmam-plugin-api/      # extension point interfaces and registry
  cmam-plugin-*         # P0 template, asset, auth, AI, MMP, branding plugins
services/
  cmam-editor-web/      # editor application/domain layer
  cmam-compile/         # compile job orchestration and backends
docker/
  tex/                  # local TeX image definition for Docker compile
```

## Prerequisites

- Node.js 20+
- pnpm 9+
- Docker Desktop, if you want PDF compilation through the Docker backend

## Install

```sh
pnpm install
```

## Start The Editor Locally

Terminal 1: start the HTTP server.

```sh
pnpm dev:server
```

Terminal 2: start the browser shell.

```sh
pnpm dev:shell
```

Open:

- Standalone editor: `http://localhost:5173/standalone`
- Embedded editor route: `http://localhost:5173/embed`
- API health check: `http://127.0.0.1:4000/api/cmam/health`

## Enable Docker PDF Compilation

Build the local TeX image once:

```sh
cd docker/tex
make build
```

Then start the server with the Docker backend:

```sh
CMAM_COMPILE_BACKEND=docker \
CMAM_COMPILE_DOCKER_IMAGE=cmam-tex:dev \
pnpm dev:server
```

The editor shell still talks only to `cmam-editor-server`; Docker is hidden behind the `CompileBackend` interface.

## Useful Commands

```sh
pnpm --filter @cmam-editor/cmam-editor-server test
pnpm --filter @cmam-editor/cmam-editor-shell test
pnpm --filter @cmam-editor/cmam-compile test
pnpm --filter @cmam-editor/cmam-editor-shell build
pnpm --filter @cmam-editor/cmam-compile build
```

## Integration With CMAMSys

`CMAMSys-Frontend` embeds `cmam-editor-shell` with:

```text
NEXT_PUBLIC_CMAM_EDITOR_URL=http://localhost:5173
```

The parent page sends a `cmam:init` message with user, team, optional paper, and a development token. The editor replies with `cmam:ready`, `cmam:context-applied`, or `cmam:error`.

## Current Limitations

- The development token is a local P0 mechanism and should be replaced by real CMAMSys SSO/JWT before production.
- Default repositories are in-memory or local file based; long-term persistence should be wired through backend adapters.
- Collaboration, history, and rich asset synchronization are represented by extension points or stubs.
- Docker compilation requires a local image and Docker Desktop.
