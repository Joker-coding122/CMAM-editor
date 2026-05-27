# cmam-plugin-api

Ownership: core.

This package is the plugin SDK for cmam-editor. It exposes the registration API, HookBus contracts, and the exact six extension point interfaces used by services and plugins.

Extension points:

1. `CompileBackend`
2. `TemplateProvider`
3. `IntegrationPlugin`
4. `AuthProvider`
5. `AssetProvider`
6. `BrandingProvider`

Prompt 3c adds callable P0 contracts:

- `BrandingProvider.resolveBranding(ctx)`
- `IntegrationPlugin.registerHooks(bus)`
- `TemplateProvider.listTemplates()` / `getTemplate(id)`
- `AuthProvider.resolveDevSession(ctx)`
- `AssetProvider.listPaperAssets(ctx)`
- `CompileBackend.describeCompileBackend()`

`cmam-plugin-api` never imports concrete plugin packages. Composition roots import plugins and register them to avoid package cycles.

## Backend switching

P0 defaults are stub-first:

- `CMAM_MMP_BACKEND=stub|http`, default `stub`
- `CMAM_AUTH_BACKEND=dev|cmam`, default `dev`
- `CMAM_ASSETS_BACKEND=stub|http`, default `stub`
- `CMAM_COMPILE_BACKEND=local|docker`, default `local`

HTTP/SSO/Docker variants are placeholders until CMAMSys backend APIs and P1 sandboxing are ready.
