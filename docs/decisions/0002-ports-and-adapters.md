# 0002. Pure `src/core`, infrastructure behind interfaces

- Date: 2026-11-30
- Status: Accepted

## Context

VeriRx will change its infrastructure over time: Memo to an Anchor program, maybe Firestore to Postgres, Netlify to AWS, WhatsApp plus SMS. If business rules are mixed with those SDKs, every swap becomes a rewrite and the rules can't be tested without live services.

## Decision

All domain logic lives in `src/core` as plain TypeScript: GS1 parsing, GTIN check digits, batch normalising, alert rules, matching and confidence levels. `src/core` never imports Firebase, Solana, WhatsApp, Netlify or network code. It defines interfaces (ports) such as `StockRepository`, `AlertRepository`, `Notifier`, `ChainAnchor` and `Extractor`. Adapters outside `src/core` implement them.

## Consequences

- Core logic is tested quickly with Vitest, no emulators or network.
- The same parser runs in the browser for offline scanning and on the server.
- Slightly more files and indirection than calling SDKs directly. Worth it.
