# AGENTS.md

Guidance for AI agents (and humans) working on SafeShare.

## What this is

SafeShare is a tiny end-to-end encrypted file-sharing app on Cloudflare Workers.
Files are encrypted in the browser with AES-GCM-256; the symmetric key lives only
in the URL fragment (`#k=...`), which browsers never send to the server. The server
stores only ciphertext (R2) and opaque metadata (KV), plus an optional server-side
password gate (PBKDF2) and a one-time download counter.

## Stack

- Cloudflare Workers (TypeScript), Hono for routing + multipart
- R2 for ciphertext blobs, Workers KV for share metadata (KV TTL auto-expires metadata)
- Biome v2 (lint + format), esbuild -> dist/worker.js, Wrangler v4, npm
- Zero runtime deps beyond Hono. No zod; validation is hand-rolled (matches `reader`).

## Commands

Always run these before considering work done:

```sh
npm install              # first time only
cp wrangler.example.toml wrangler.toml   # needed for tests/types (gitignored)
npm run types            # generate worker-configuration.d.ts (required for typecheck)
npm run lint             # biome check src + test — must pass
npm run build            # esbuild bundle         — must pass
npm run typecheck        # tsc --noEmit            — must pass
npm test                 # vitest (Workers pool)  — must pass
npm run dev              # local dev on http://localhost:8787
```

Tests use `@cloudflare/vitest-plugin` running in the Workers runtime via
Miniflare. Test files live in `test/` and access bindings via
`import { env } from "cloudflare:workers"`. Reset state between tests with
`import { reset } from "cloudflare:test"`.

## Provisioning bindings (one-time)

```sh
wrangler kv namespace create SHARES        # paste id into wrangler.toml
wrangler r2 bucket create safeshare
wrangler secret put TOKEN_SECRET            # random 32+ byte string
```

Optionally add an R2 bucket lifecycle rule to sweep orphaned ciphertext blobs
(KV metadata auto-expires via TTL; R2 objects for never-accessed shares are the gap):

```sh
wrangler r2 bucket lifecycle add safeshare --prefix "" --expire-days 8
```

## Conventions

- Follow the style already in place. Prefer slightly more verbose, semantic code over terse code.
- Guard clauses and early returns; `is*`/`has*`/`should*` predicate helpers.
- SCREAMING_SNAKE_CASE for module constants, camelCase for functions and variables.
- Typed errors in `src/errors.ts`; user-facing strings in `src/messages.ts` (do not inline them).
- Security headers (`hardenedHeaders`) on every response; strict CSP.
- UI follows the molnos lineage (SBOM Lens / molnos.cloud / Hertz to Pitch): near-black
  paper (#06070a) or warm paper light, monochrome ink, hairlines, white/ink-fill
  primary actions with bordered-ghost secondary, semantic color only for status,
  `light-dark()` theme resolution via `data-theme` on `<html>`. Keep new markup in this
  idiom (wordmark header, hero type, hairline panel, footer fine print).
- No comments unless something is genuinely non-self-evident. JSDoc on public functions.
- Never commit secrets. Use `.dev.vars` (gitignored) locally and `wrangler secret` in prod.

## Known limitations (by design, for "tiny")

- KV has no transactions. One-time download is enforced by incrementing `downloadCount`
  in KV before streaming (after the R2 object is confirmed to exist) and, for
  `maxDownloads === 1`, deleting the R2 object and clearing any server-stored decryption
  key after the stream. Under truly concurrent requests the one-time guarantee does not
  hold — two requests can both pass the count check. For real atomicity, upgrade to D1
  (transactional UPDATE ... WHERE downloadCount < maxDownloads RETURNING) or a Durable
  Object. Also note: a download is consumed when it is served, not when the client
  finishes receiving, so a dropped connection still spends one download.
- Share ids are memorable 8-character hex slugs BY DESIGN. They are not unguessable.
  Enumeration is blunted, not prevented, by per-IP KV rate limiting (fixed window,
  best-effort, eventually consistent) on upload, verify, and download. Short-URL mode
  plus a memorable id means anyone who guesses the id opens the file — always pair it
  with a password.
- `POST /api/upload` fails closed: without `UPLOAD_TOKEN` it returns 503 unless
  `ALLOW_OPEN_UPLOADS=true` is set explicitly. Set one or the other deliberately.
- Password hashing is PBKDF2-SHA-256 at 210k iterations; records created earlier used
  100k and store their count in `passwordIterations` (records without the field verify
  against the legacy 100k parameter set).
- Rate limiting is KV-based and best-effort: fixed windows, read-modify-write races
  allowed, per-IP (`cf-connecting-ip`) — attackers rotating IPs bypass it. It exists to
  blunt enumeration and brute force, not to enforce quotas.
- Download capability tokens travel in the `x-download-token` header, never the URL.
- Browser SubtleCrypto encrypts the whole plaintext in memory, so E2E uploads are capped
  at MAX_ENCRYPTED_BYTES (100 MB). Larger files would need chunked GCM or plaintext mode.
