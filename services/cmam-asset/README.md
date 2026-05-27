# cmam-asset

Ownership: core.

This service owns editor-side asset access. Business code must depend on the `AssetProvider` interface from `cmam-plugin-api` so modeling and programming materials can switch between stub and HTTP providers later.

Prompt 0 only creates the empty package skeleton.
