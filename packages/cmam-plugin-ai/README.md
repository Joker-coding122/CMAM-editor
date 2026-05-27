# cmam-plugin-ai

Ownership: plugin.

This package is the AI polishing plugin placeholder. It intentionally stays minimal in Prompt 3c and does not add a new extension point category.

Prompt 5 exposes `createCmamAiPlaceholderPlugin()` as an `IntegrationPlugin` that only annotates `ui.toolbar` metadata:

- `plugin: cmam-plugin-ai`
- `status: placeholder`

Real AI polishing, generation, or review capabilities are deferred to Prompt 6+ and must reuse existing CMAM boundaries unless the six-extension-point rule is intentionally revised by the project owner.
