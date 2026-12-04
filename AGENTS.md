# AGENTS.md

Read this first. It tells any person or AI agent working in this repo what VeriRx is, how the code is laid out, and the rules for changing it.

## What VeriRx is

VeriRx makes sure NAFDAC drug recalls and counterfeit alerts reach the pharmacies and patent medicine stores holding the affected batch, and records on Solana when each shop acted.

- **Main users:** pharmacies and patent medicine stores (PPMVs). They record stock when it arrives and get WhatsApp alerts when a batch they hold is recalled.
- **Public:** anyone can look up a batch or a shop's public record. No account needed.
- **Reviewers:** approve every alert before it goes out.
- **NAFDAC:** later, combined numbers only, with shops' agreement.

Funded by the MLH x Solana microgrant (Nov 2026). Build window ends **Dec 31 2026**.

The full architecture (principles, flows, data model, security, build order) is in the doc "VeriRx Architecture: Recall Reaches the Shelf". Decisions are summarised in `docs/decisions/`. Progress is in `docs/log.md`.

## Current state (Dec 2026)

The live site is the **legacy demo** from the grant application: a manufacturer registers a batch with a wallet (Solana Memo on devnet), it is indexed in Firestore `batches`, and anyone can verify it by batch ID. That flow is being replaced by the recall flow described above (see ADR 0001). Don't build new features on the legacy register flow.

## Stack

- TanStack Start (React 19, TypeScript, file-based routes in `src/routes/`), Vite 8, Tailwind CSS 4, shadcn/ui components in `src/components/ui/`
- Firebase Firestore, project `verirx-7c0b0`
- Solana devnet: `@solana/web3.js`, wallet adapter (legacy demo only), Memo program `MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`
- Hosting: Netlify (`netlify.toml`: `npm run build`, publish `dist/client`)
- Package manager: **npm** (commit `package-lock.json`, install with `npm ci`)

## Commands

```bash
npm ci            # install exactly what the lockfile says
npm run dev       # local dev server
npm run build     # production build (run before every push)
npm run lint      # eslint
npm test          # Vitest, core tests (src/**/*.test.ts)
```

Run `npm test` and `npm run build` before every push.

## Layout

```
src/
  routes/          pages (index, register = legacy, verify = legacy)
  components/      UI; *.client.tsx files are browser-only (wallet code)
  lib/             firebase, solana-memo, batch-index (legacy demo)
  core/            pure TypeScript domain logic (GS1, dates, identifiers, matcher, ports); tests in core/__tests__
netlify/functions/ (planned) API, webhook, feed poller, outbox worker
programs/          (planned) Anchor program verirx_registry
docs/
  decisions/       ADRs, one file per decision
  log.md           dated progress log + open items
```

## Rules for every change

1. **Plan first, then one change at a time.** Each change is small, tested, and builds cleanly before it is pushed.
2. **Keep `src/core` pure.** It must never import Firebase, Solana, WhatsApp, Netlify or any network code. Infrastructure plugs in through interfaces (ports and adapters, ADR 0002).
3. **The server decides.** The browser reads codes and shows results. Matches, verification status and chain writes are decided on the server.
4. **A person approves everything AI produces** before any shop is alerted (ADR 0006). AI output is always validated against a schema.
5. **Append-only history.** Alerts, shop responses and audit records are never edited or deleted. Fix mistakes with a new record (for example a retraction).
6. **Side effects go through the outbox** (WhatsApp sends, chain writes), each with an idempotency key.
7. **No personal data on chain, ever.** Only hashes, status codes and times (ADR 0005).
8. **No secrets in Git.** Server keys live in Netlify environment variables. The Firebase web config in `src/lib/firebase.ts` is public by design; security comes from Firestore rules and App Check, not from hiding it.
9. **Honest wording.** Say "No NAFDAC alert found for this batch", never "This drug is genuine".
10. **Mobile first.** Every screen is checked at 360px width.
11. **Writing style for user-facing text, docs and comments:** plain, human sentences. Don't use dashes to insert an extra thought mid-sentence; hyphenated words (end-to-end) are fine.
12. **Hard-to-undo choices get an ADR** in `docs/decisions/`. Every working session adds a dated entry to `docs/log.md`.
13. **Risky work goes on a branch** with a pull request; small safe changes can go straight to `main`.

## Known quirks

- Solana wallet code must stay in `*.client.tsx` files loaded with `createClientOnlyFn`; importing it in a route file crashes SSR on Netlify (rpc-websockets/uuid ESM issue).
- `src/lib/lovable-error-reporting.ts` is leftover from the Lovable starter and does nothing outside Lovable. Safe to remove in a cleanup change.
