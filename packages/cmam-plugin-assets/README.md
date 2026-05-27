# cmam-plugin-assets

Ownership: plugin.

This package is the P0 asset provider plugin.

`createStubAssetProvider()` returns two Prompt 5 demo assets for P0:

- `cmam-asset-modeling-hand-demo`
- `cmam-asset-programmer-demo`

`createHttpAssetProvider()` is reserved for the future CMAMSys Assets API and throws `CMAM_NOT_IMPLEMENTED_HTTP_ASSET_PROVIDER`.

Backend switch: `CMAM_ASSETS_BACKEND=stub|http`, default `stub`.
