# cmam-embed-protocol

Ownership: core.

`@cmam-editor/cmam-embed-protocol` defines the shared iframe `postMessage` protocol used between CMAMSys and cmam-editor. It is a pure TypeScript package with no app shell, server route, or browser-only runtime dependency.

## Messages

All messages use the same envelope:

```ts
interface CmamEmbedEnvelope<TPayload = unknown> {
  version: 1;
  type: CmamEmbedMessageType;
  payload: TPayload;
}
```

| Type | Direction | Status | Payload |
| --- | --- | --- | --- |
| `cmam:init` | parent to child | P0 strict validation | `CmamInitPayload` |
| `cmam:ready` | child to parent | P0 factory | `CmamReadyPayload` |
| `cmam:context-applied` | child to parent | P0 factory | `CmamContextAppliedPayload` |
| `cmam:error` | child to parent | P0 factory | `CmamErrorPayload` |
| `cmam:mmp` | child to parent | 6.3 reserved | `CmamMmpPayload` |
| `cmam:request-assets` | parent/child | 6.3 reserved | `CmamRequestAssetsPayload` |
| `cmam:assets` | parent/child | 6.3 reserved | `CmamAssetsPayload` |
| `cmam:ai-request` | parent/child | 6.3 reserved | `CmamAiRequestPayload` |
| `cmam:ai-result` | parent/child | 6.3 reserved | `CmamAiResultPayload` |
| `cmam:outline` | child to parent | 6.3 reserved | `CmamOutlinePayload` |

Reserved 6.3 message types are exported and recognized by `isKnownCmamEmbedMessageType`. P0 envelope parsing accepts them without deep payload validation.

## Dev Token

P0 dev tokens are unsigned `base64url(JSON)` values:

```ts
interface CmamDevTokenClaims {
  userId: string;
  teamId: string;
  displayName: string;
  iat: number;
  exp: number;
}
```

The fields match `CmamDevSession` from `@cmam-editor/cmam-plugin-api`. `buildCmamDevToken` uses an 8 hour default TTL. Invalid JSON, missing fields, and expired tokens throw `CmamEmbedTokenError` with `INVALID_TOKEN` or `TOKEN_EXPIRED`.

Prompt 8 replaces the P0 dev token with signed JWT/SSO.

## Origin Rules

`parseAllowedOrigins` reads comma-separated origin strings, trims whitespace, and removes empty entries. `isAllowedOrigin` uses exact matching plus the dev-only wildcard `http://localhost:*`, which matches any numeric localhost port.

Default allowlist:

```ts
["http://localhost:3000"]
```

Security rules for integration:

- The child page must check `event.origin` with `isAllowedOrigin` or `assertAllowedOrigin` before reading `event.data`.
- Replies must use `event.source.postMessage(envelope, event.origin)` instead of `*`.
- Production allowlists should use exact CMAMSys origins only.

## CMAMSys Integration Sketch

Parent page:

```ts
import { buildCmamDevToken, createCmamInitEnvelope } from "@cmam-editor/cmam-embed-protocol";

const token = buildCmamDevToken(userId, teamId, displayName);
const envelope = createCmamInitEnvelope({
  userId,
  teamId,
  displayName,
  token,
  source: "cmamsys",
  paperId,
  locale: "zh-CN",
});

iframe.contentWindow?.postMessage(envelope, "http://localhost:3001");
```

Child page:

```ts
import {
  CMAM_DEFAULT_ALLOWED_ORIGINS,
  assertAllowedOrigin,
  parseCmamEmbedEnvelope,
  parseCmamInitPayload,
} from "@cmam-editor/cmam-embed-protocol";

window.addEventListener("message", event => {
  assertAllowedOrigin(event.origin, CMAM_DEFAULT_ALLOWED_ORIGINS);
  const envelope = parseCmamEmbedEnvelope(event.data);
  if (envelope.type !== "cmam:init") return;

  const payload = parseCmamInitPayload(envelope.payload);
  applyCmamContext(payload);
});
```
