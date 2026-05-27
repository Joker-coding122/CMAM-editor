# cmam-plugin-auth-cmam

Ownership: plugin.

This package is the P0 auth provider plugin.

`createDevAuthProvider()` returns a development session. Prompt 5 supports these overrides:

- `CMAM_DEV_USER_ID`
- `CMAM_DEV_TEAM_ID`
- `CMAM_DEV_DISPLAY_NAME`

`createCmamSsoAuthProvider()` is reserved for the future CMAMSys SSO API and throws `CMAM_NOT_IMPLEMENTED_CMAM_SSO_AUTH_PROVIDER`.

Backend switch: `CMAM_AUTH_BACKEND=dev|cmam`, default `dev`.
