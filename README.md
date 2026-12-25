# VeriRx

Making sure NAFDAC drug recalls reach the shelf, with a public record on Solana.

[![CI](https://github.com/mudimurtala/verirx/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mudimurtala/verirx/actions/workflows/ci.yml)

Live site: https://verirx.netlify.app

## Contents

- [The problem](#the-problem)
- [What works today](#what-works-today)
- [Code tour](#code-tour)
- [Design decisions](#design-decisions)
- [Testing](#testing)
- [Field notes from real packs](#field-notes-from-real-packs)
- [Run it locally](#run-it-locally)
- [How this was built](#how-this-was-built)
- [The story behind this](#the-story-behind-this)
- [Roadmap](#roadmap)

## The problem

When NAFDAC recalls a batch of medicine, the notice goes up on a website. Nothing turns that notice into data, nothing pushes it to the small pharmacies and patent medicine stores (PPMVs) that actually hold the batch, and nothing records whether they took it off the shelf.

Nigeria already has good tools for checking whether one pack is genuine (scratch codes from Sproxil, mPedigree and others, NAFDAC's Greenbook, Chekkit, RxAll). VeriRx doesn't repeat them. It fills the gap after a problem is known:

1. **Shops record stock as it arrives.** They scan whatever code the pack carries, or type the batch and dates printed on it. No new stickers, no manufacturer sign-up.
2. **Recalls are matched to that stock.** A NAFDAC notice becomes a structured rule, checked by a person, then matched by barcode, NAFDAC number and batch.
3. **Shops are alerted and their response is recorded.** A WhatsApp alert goes out, the shop marks the batch removed, and the times are anchored on Solana so anyone can check them later without trusting VeriRx.

## What works today

| Working now | Coming next |
| --- | --- |
| Shop sign-in by email link and shop setup | Reading the printed batch, dates and NAFDAC number from a photo |
| Receiving stock by phone camera, photo, USB scanner or typing | Turning NAFDAC notices into rules, with a person approving each one |
| Reads GS1 DataMatrix, EAN and UPC barcodes, QR codes and GS1 Digital Link addresses | Matching rules to shop stock and sending WhatsApp alerts |
| Expiry warnings and validation on every entry, in the browser and again in Firestore rules | Proof of alerts and shop responses on Solana |
| 55 unit tests and 18 security rules tests on every push | Pilot with 1 to 3 shops |

The `/verify` page is the original grant demo (a manufacturer batch written with the Solana Memo program on devnet). It stays online as a demo while the recall flow replaces it.

## Code tour

If you have ten minutes, read in this order.

### 1. `src/core`: the domain, in plain TypeScript

Everything that decides something lives here, with no React, Firebase, Solana or network code (ADR 0002). That is what makes it easy to test.

| File | What it does | Worth a look |
| --- | --- | --- |
| [`gs1.ts`](src/core/gs1.ts) | Parses GS1 data from a DataMatrix: barcode number (01), expiry (17), batch (10), serial (21) | Handles the raw form with the invisible group separator and the bracketed form; variable length fields; day `00` meaning end of month |
| [`gtin.ts`](src/core/gtin.ts) | Barcode number check digits and normalising to 14 digits | `gtinItemKey` lets a case barcode and a pack barcode match |
| [`dates.ts`](src/core/dates.ts) | Reads dates as Nigerian packs print them: `03/2029`, `17-08-29`, `FEB - 2029` | Day first; month-only dates become the last day of the month |
| [`identifiers.ts`](src/core/identifiers.ts) | Cleans batch numbers (`B.No.: u3acf 024` becomes `U3ACF024`) and NAFDAC numbers (`a4 4719` becomes `A4-4719`) | `batchLookalikeKey` catches O/0, I/1 and S/5 mix-ups |
| [`codes.ts`](src/core/codes.ts) | Decides what a scanned code means: full GS1 data, just a barcode number, or nothing useful | Real codes from local packs are the test cases |
| [`stock.ts`](src/core/stock.ts) | The receive form's rules (zod schema), filling the form from a scan, and warnings | Errors are written for shop staff, not developers |
| [`matcher.ts`](src/core/matcher.ts) | Decides whether a stock item is covered by a recall, and how sure it is: exact, strong or possible | Confidence is the weaker of the product match and the batch match |
| [`ports.ts`](src/core/ports.ts) | Interfaces for storage, notifications, the chain and AI extraction | Adapters plug in from outside; the core never imports an SDK |

### 2. [`firestore.rules`](firestore.rules): the server's say

The browser can't be trusted, so the rules check everything again: who may create a shop (only for themselves, always "unverified"), exact field lists, formats like `A4-4719` and ISO dates, quantities, and that the time comes from the server. Stock history is append-only: no edits or deletes from the browser. The tests for every rule are in [`tests/rules/firestore.rules.test.ts`](tests/rules/firestore.rules.test.ts).

### 3. The receive flow, from screen to storage

- [`src/routes/shop_.receive.tsx`](src/routes/shop_.receive.tsx): the screen. Scan or type, then a confirm step showing the cleaned values and warnings before anything is saved.
- [`src/components/code-scanner.tsx`](src/components/code-scanner.tsx): camera and photo scanning. Every other frame it reads only the middle of the picture at full detail, because the codes on medicine packs are tiny.
- [`src/lib/barcode-reader.ts`](src/lib/barcode-reader.ts): on-device decoding with zxing (WebAssembly), loaded only when someone scans and served from this site rather than a CDN. No image leaves the phone.
- [`src/lib/stock.ts`](src/lib/stock.ts) and [`src/lib/shops.ts`](src/lib/shops.ts): thin Firestore adapters that follow the rules above.
- [`src/lib/auth.ts`](src/lib/auth.ts): passwordless email-link sign-in.

### 4. Decisions and progress

- [`docs/decisions/`](docs/decisions/): eight short architecture decision records, each with the context, the decision and its consequences.
- [`docs/log.md`](docs/log.md): a dated log of every working session, including what went wrong (for example, why the laptop webcam couldn't read codes) and what was changed.
- [`AGENTS.md`](AGENTS.md): the rules for anyone, person or AI, changing this code.

## Design decisions

- **A pure core.** Decisions live in `src/core` with no framework or network code, so they are fast to test and easy to move to the server later (ADR 0002).
- **The server decides.** The browser reads codes and shows results; storage rules and, later, server functions decide what is accepted.
- **Append-only history.** Stock, alerts and responses are never edited or deleted. Mistakes are fixed with a new record.
- **A person approves anything AI produces** before any shop is alerted (ADR 0006).
- **No personal data on chain.** Only hashes, status codes and times go to Solana (ADR 0005).
- **Honest wording.** VeriRx says "No NAFDAC alert found for this batch", never "This drug is genuine".
- **Mobile first.** Every screen is checked at 360px, the width of a typical phone in Nigeria.

## Testing

```bash
npm test             # 55 unit tests for src/core (Vitest)
npm run test:rules   # 18 Firestore rules tests in the emulator (needs Java 25+ and firebase-tools)
npm run typecheck
npm run lint
```

- The unit tests use data from real packs: the Lofnac DataMatrix, the printed dates on Vatem-DS, the RBCARE barcode, the Aceclomol QR code, and the Levofloxacin QR that must be refused.
- The rules tests try to break the rules: signed-out writes, shops that claim to be verified, extra fields, made-up timestamps, stock recorded in someone else's name, edits and deletes.
- [GitHub Actions](.github/workflows/ci.yml) runs all of this on every push to `main` and `dev`.

## Field notes from real packs

What packs in Nigerian shops actually carry decides what VeriRx must read. So far:

| Pack | Made in | Code on the pack | Batch and expiry in the code? |
| --- | --- | --- | --- |
| Lofnac suppositories | India | GS1 DataMatrix | Yes |
| Vatem-DS | Nigeria (Ilorin) | Sproxil scratch label only | No, printed only |
| Levofloxacin 500mg | India, for a Nigerian marketer | mPedigree scratch label, and a QR with a private number | No, printed only |
| RBCARE 20mg | India, for a Nigerian marketer | EAN-13 barcode | No, printed only |
| Aceclomol | India, for a Nigerian marketer | QR with the barcode number and product name | No, printed only |

Four of five packs print the batch and expiry only as text. That is why reading the printed details from a photo is the next step.

## Run it locally

```bash
git clone https://github.com/mudimurtala/verirx.git
cd verirx
npm ci
npm run dev
```

Open http://localhost:5173 (use `localhost`, not `127.0.0.1`, because only `localhost` is allowed for Firebase sign-in). The camera only works on `localhost` or https.

The Firebase web config in `src/lib/firebase.ts` is public by design; security comes from `firestore.rules`. To use your own Firebase project, replace that config, enable email-link sign-in, and deploy the rules with `firebase deploy --only firestore:rules`.

## How this was built

- **Stack:** TanStack Start (React 19, TypeScript), Vite, Tailwind CSS, Firebase (Auth and Firestore), zxing-wasm, Solana web3.js, Netlify.
- **Starting point:** the first version of the interface (layout, shadcn/ui components, the header and footer styling) came from a Lovable starter. It has since been rewritten for this direction, and the Lovable tooling removed.
- **What sits on top of it:** the domain core, the Firestore rules and their tests, sign-in, shop setup, the receive flow, code scanning, the CI pipeline and the decision records.
- **How the work is done:** small steps, each tested before it is pushed. I use AI as a pair programmer (Claude), and I review, test and commit every change myself.

## The story behind this

What does a microbiology graduate have to do with writing code? Most people would not find an easy answer. Neither did I, for a long time.

I studied microbiology at university, and I have spent time close to healthcare, close enough to know how much trust people place in a box of medicine without any real way of checking what is actually inside it.

Long before that, though, I was the kid who could not leave a phone alone. I needed to know how it worked, how a screen full of icons ends up letting me call someone across the country, or how an app turns a thought into something real. That curiosity is what pulled me toward software engineering, and it is still the same curiosity behind almost everything I build.

Then MLH happened. If you know the Major League Hacking community, you know they do not let you stay comfortable for long. That is how I ended up in the 100 Days of Solana challenge, a daily commitment to learn Solana one small piece at a time. I did not finish it, but I understood enough to know that a record that cannot be quietly changed is exactly what medicine needs.

The first version of VeriRx let a manufacturer register a batch on Solana so anyone could check it. It won the MLH x Solana microgrant. Then I did the research properly and found that checking a single pack is already a crowded space in Nigeria. What nobody does is make sure that when a batch is recalled, the shops still holding it hear about it and act. So VeriRx changed direction, toward the pharmacies and drug stores where medicine actually changes hands.

Health and a lifelong curiosity about how technology works finally had a real reason to meet. That is who I am.

<details>
<summary>Original grant demo video (manufacturer flow, Nov 2026)</summary>

https://github.com/user-attachments/assets/f773a03c-e6a0-4aaf-8601-73afa3a3be8e

</details>

## Roadmap

1. Read printed batch, dates and NAFDAC number from a photo, with the shop confirming every field.
2. NAFDAC notices into structured rules, approved by a person.
3. Matching and WhatsApp alerts, with shops replying "Removed", "Not in my shop" or "Need help".
4. Solana proofs of when each alert went out and when each shop responded, first with the Memo program, then a small Anchor program.
5. A pilot with real shops, then Yoruba and Hausa.

## Acknowledgments

Thanks to MLH for the 100 Days of Solana challenge and the Solana microgrant, and for consistently pushing builders like me past what feels comfortable.
