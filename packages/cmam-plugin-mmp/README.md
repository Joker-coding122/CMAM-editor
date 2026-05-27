# cmam-plugin-mmp

Ownership: plugin.

This package is the P0 MMP integration plugin.

It implements `IntegrationPlugin.registerHooks(bus)` and binds:

- `compile.before`
- `compile.after`
- `save.after`

The stub handler annotates hook metadata with `plugin: "cmam-plugin-mmp-stub"`, records events in memory for tests, and appends JSONL rows to `CMAM_MMP_STUB_PATH` or `data/cmam-mmp/events.jsonl`.

Each JSONL row has `{ ts, hook, paperId, teamId, userId?, jobId?, status?, source: "stub" }`.

`createHttpMmpIntegrationPlugin()` is reserved for the future CMAMSys MMP API and throws `CMAM_NOT_IMPLEMENTED_HTTP_MMP_ADAPTER`.

Backend switch: `CMAM_MMP_BACKEND=stub|http`, default `stub`.
