# Haphazard-only settings

Environment variables this fork adds on top of upstream Radaric. Unset means upstream behaviour.

| Variable | Values | Effect |
| --- | --- | --- |
| `ALLOW_SIGNUP` | `false` | The first account is created (and becomes ADMIN); every new account after that is refused (credential sign-up answers 403, OAuth sign-up is refused). Existing accounts sign in as normal. Code: `lib/haphazard/signup-gate.ts` |
