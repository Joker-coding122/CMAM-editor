# cmam-editor-web

Ownership: core.

This service is the CMAM editor web entrypoint. It hosts the P0 paper workspace use cases and depends on plugin interfaces for templates, auth, assets, branding, and integrations.

Prompt 3c wires the plugin skeleton through `createCmamEditorWebP0()`:

- registers exactly six extension kinds through `cmam-plugin-api`
- binds MMP stub hooks through `IntegrationPlugin.registerHooks()`
- resolves workspace branding through `BrandingProvider.resolveBranding()`
- keeps compile requests behind the web compile gateway instead of direct process spawning
