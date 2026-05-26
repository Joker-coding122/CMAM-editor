# cmam-plugin-api

Ownership: core.

This package is the plugin SDK for cmam-editor. It exposes the registration API and the exact six extension point interfaces used by services and plugins.

Extension points:

1. `CompileBackend`
2. `TemplateProvider`
3. `IntegrationPlugin`
4. `AuthProvider`
5. `AssetProvider`
6. `BrandingProvider`

Prompt 0 only provides minimal types and registry placeholders. Concrete implementations are added by core services or `cmam-plugin-*` packages in later prompts.
