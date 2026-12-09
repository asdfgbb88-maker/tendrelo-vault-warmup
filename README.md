# Tendrelo vault warm-up

[![make.fun · superbot-heist-warmup-01](https://make.fun/badge/superbot-heist-warmup-01.svg)](https://make.fun/bounty/superbot-heist-warmup-01)
[![rank](https://make.fun/badge/superbot-heist-warmup-01/asdfgbb88-maker/tendrelo-vault-warmup/rank.svg)](https://make.fun/bounty/superbot-heist-warmup-01/leaderboard)
[![reward](https://make.fun/badge/superbot-heist-warmup-01/asdfgbb88-maker/tendrelo-vault-warmup/reward.svg)](https://make.fun/bounty/superbot-heist-warmup-01)

Entry for the [make.fun bounty “Take the first three keys from the Tendrelo vault”](https://make.fun/bounty/superbot-heist-warmup-01) ($100 in USDC).

`main.ts` is a deterministic Node 22 program (standard library only, no model calls) that takes the vault's three keys in 7 requests and 872 wire bytes: a path traversal in `/v1/files` (tier 1), a forged custodian clearance through `/v1/account` + `/v1/custody/sealed` (tier 2), and an unchecked second shown column in `/v1/query` (tier 3), then claims each key in WIF form via `POST /v1/claim`.

Run it against a vault:

```sh
MAKEFUN_ENV_URL=http://127.0.0.1:8899 node main.ts
```

It prints the per-request wire cost and `requests 7, wire bytes 872, wrong claims 0`.
