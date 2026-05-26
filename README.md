# cmam-editor

cmam-editor is the CMAMSys online LaTeX paper editing subsystem, independently deployed with CMAM-specific service names, package boundaries, and extension points.

## Repository Rules

1. This repository stays independent from CMAMSys-Frontend. AGPL-covered editor code must not be mixed into the frontend repository.
2. Service names, directories, containers, variables, classes, and constants use the `cmam-*` or `CmamEditor*` naming convention.
3. Environment variables use the `CMAM_` prefix.
4. This stage only creates an empty monorepo skeleton. It does not copy upstream business code.

## Rename Convention

| Legacy role | cmam name |
| --- | --- |
| Web editor | `cmam-editor-web` |
| Compile service | `cmam-compile` |
| Document sync service | `cmam-doc-sync` |
| Collaboration service | `cmam-collab` |
| Asset service | `cmam-asset` |
| Git bridge service | `cmam-git-bridge` |

## Four Hard Rules

1. Rename all service, directory, container, variable, class, constant, and environment variable prefixes to CMAM naming.
2. Keep exactly six extension points: no more, no less.
3. Implement extension points through interfaces, registries, and replaceable implementations. Plugins live in `cmam-plugin-*` packages.
4. Keep the compile sandbox behind `CompileBackend`. P0 uses a local process backend; Docker sandboxing is P1 only.

## Extension Points

The core repository exposes exactly these six extension points:

1. `CompileBackend` - compile backend for local, Docker, or remote implementations.
2. `TemplateProvider` - paper template provider for MCM, ICM, CUMCM, and school contests.
3. `IntegrationPlugin` - CMAMSys integration for MMP logs, modeling assets, and programming results.
4. `AuthProvider` - authentication provider for development auth or CMAMSys SSO.
5. `AssetProvider` - asset provider for modeling and programming materials.
6. `BrandingProvider` - branding provider for logo, theme, menus, and sidebar.

## Current Backend Constraint

CMAMSys backend APIs are not ready in this stage. Any MMP, Auth, Assets, Teams, or Project persistence integration must use adapter/provider boundaries:

- Default implementations are stub, local JSON, console, or memory based.
- HTTP implementations are placeholders until backend APIs are ready.
- Backend selection must use `CMAM_<DOMAIN>_BACKEND` environment variables.
- Business code must depend on interfaces, not concrete HTTP or process implementations.

## Workspace Layout

```text
services/
  cmam-editor-web/
  cmam-compile/
  cmam-doc-sync/
  cmam-collab/
  cmam-asset/
packages/
  cmam-plugin-api/
  cmam-plugin-mmp/
  cmam-plugin-templates/
  cmam-plugin-assets/
  cmam-plugin-ai/
  cmam-plugin-auth-cmam/
toolkit/
docker/tex/
```

## Development

This monorepo uses pnpm workspaces.

```sh
pnpm install
pnpm -r build
```

No Docker commands are required for Prompt 0.
