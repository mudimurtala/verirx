# VeriRx

Making sure NAFDAC drug recalls reach the shelf, with a public record on Solana.

[![CI](https://github.com/mudimurtala/verirx/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mudimurtala/verirx/actions/workflows/ci.yml)

Live site: https://verirx.netlify.app

## Contents

- [The problem](#the-problem)
- [How VeriRx solves it](#how-verirx-solves-it)
- [What works today](#what-works-today)
- [Code tour](#code-tour)
- [Design decisions](#design-decisions)
- [Testing](#testing)
- [Field notes from real packs](#field-notes-from-real-packs)
- [Run it locally](#run-it-locally)
- [How this was built](#how-this-was-built)
- [Words used in this README](#words-used-in-this-readme)
- [The story behind this](#the-story-behind-this)
- [Roadmap](#roadmap)

## The problem

NAFDAC is Nigeria's food and drug regulator. When it finds that a batch of medicine is fake, contaminated or not working as it should, it publishes a recall: a notice telling everyone to stop selling that batch.

The trouble is where that notice goes. It is posted on a website. Nobody turns it into a list a computer can check, nobody pushes it to the small pharmacies and patent medicine stores (PPMVs, the neighbourhood drug shops) that may still have the batch on their shelves, and nobody records whether those shops actually removed it. So a recalled drug can keep being sold for weeks.

Nigeria already has good tools for checking whether a single pack is genuine, such as the scratch codes from Sproxil and mPedigree, NAFDAC's Greenbook, Chekkit and RxAll. VeriRx doesn't try to repeat them. It works on the gap that comes after a problem is already known: getting the recall to the right shops, fast, and keeping proof.

## How VeriRx solves it

1. **Shops record their stock as it arrives.** When a delivery comes in, the shop scans whatever code is on the pack with a phone camera, or types the batch number and expiry date printed on the box. There are no new stickers to print and no manufacturer has to sign up.
2. **Recalls are matched to that stock.** A NAFDAC notice is turned into a structured rule (which product, which batches). A person checks every rule before it is used. VeriRx then compares it with what each shop recorded, using the product's barcode number, its NAFDAC registration number and the batch number.
3. **Shops are alerted, and their response is recorded.** Every shop holding an affected batch gets a WhatsApp message. The shop replies that it has removed the batch. The time of the alert and the time of the reply are written to Solana, a public blockchain, so anyone can check later when a shop was told and when it acted, without having to trust VeriRx.

## What works today

| Working now | Coming next |
| --- | --- |
| A shop owner can sign in with just an email link (no password) and set up their shop | Reading the printed batch, dates and NAFDAC number from a photo of the pack |
| Recording stock by phone camera, by uploading a photo, with a USB barcode scanner, or by typing | Turning NAFDAC recall notices into rules, with a person approving each one |
| Reading the codes found on real packs: GS1 DataMatrix, normal barcodes (EAN and UPC), QR codes and GS1 web-address codes | Matching those rules to each shop's stock and sending WhatsApp alerts |
| Expiry warnings, and checks on every entry both in the app and again on the database | Writing proof of each alert and each shop's reply to Solana |
| 59 automated unit tests and 18 security rules tests that run on every change | A trial with 1 to 3 real shops |

The "Check a batch" page is the original demo from the grant application, where a manufacturer wrote a batch to Solana's test network. It stays online so visitors can try it, while the recall flow replaces it.

## Code tour

If you have ten minutes, read the code in this order. Each part builds on the one before it.

### 1. `src/core`: the rules of the problem, in plain TypeScript

This folder holds every piece of logic that makes a decision: what a barcode means, whether a date is valid, whether a shop's stock matches a recall. It deliberately has no screens, no database code and no internet calls (ADR 0002). Because of that, each piece can be tested on its own in milliseconds, and the same logic can later run on a server without changes.

| File | What it does, in plain words | Worth a look |
| --- | --- | --- |
| [`gs1.ts`](src/core/gs1.ts) | Reads the data hidden inside a DataMatrix (the small square code on some packs): the product's barcode number, expiry date, batch number and serial number | Handles the invisible separator character between fields, both formats scanners produce, and the rule that day `00` means the last day of the month |
| [`gtin.ts`](src/core/gtin.ts) | Checks that a barcode number is real using its last digit (a check digit), and stores every barcode in the same 14-digit form | `gtinItemKey` lets the barcode on a carton match the barcode on a single pack inside it |
| [`dates.ts`](src/core/dates.ts) | Reads dates the way Nigerian packs print them, for example `03/2029`, `17-08-29` or `FEB - 2029` | Day comes before month, and a date with only a month and year means the end of that month |
| [`identifiers.ts`](src/core/identifiers.ts) | Cleans up what people type, so `B.No.: u3acf 024` becomes `U3ACF024` and `a4 4719` becomes the NAFDAC number `A4-4719` | `batchLookalikeKey` catches letters that are easy to confuse with numbers, like O and 0, I and 1, S and 5 |
| [`codes.ts`](src/core/codes.ts) | Decides what a scanned code means: full pack details, only a barcode number, or nothing useful | The test cases are real codes from packs bought in Nigeria |
| [`stock.ts`](src/core/stock.ts) | The rules for the stock form (using the zod library), filling the form from a scan, and the warnings shown before saving | Error messages are written for shop staff, not for developers |
| [`matcher.ts`](src/core/matcher.ts) | Decides whether a shop's stock is covered by a recall, and how sure it is: exact, strong or possible | The final confidence is the weaker of the product match and the batch match, so a doubtful batch number never produces a confident alert |
| [`ports.ts`](src/core/ports.ts) | Describes what the core needs from the outside world (storage, messages, the blockchain, AI) without saying how it is done | The database and messaging code plug in from outside, so the core never depends on any one company's service |

### 2. [`firestore.rules`](firestore.rules): the database's own guard

Anything running in a browser can be tampered with, so the app's checks alone are not enough. Firestore (the database) has its own rules, and VeriRx uses them to check every write again on the server side. A shop can only be created by its owner, always starts as "unverified", must contain exactly the expected fields, and must use valid formats such as `A4-4719` for NAFDAC numbers. The time of every entry comes from the server, not the phone. Stock history can only grow: entries can't be edited or deleted from the app. Every one of these rules has tests in [`tests/rules/firestore.rules.test.ts`](tests/rules/firestore.rules.test.ts).

### 3. Recording stock, from the screen to the database

- [`src/routes/shop_.receive.tsx`](src/routes/shop_.receive.tsx): the screen a shop uses. They scan or type, then see a confirm step with the cleaned-up details and any warnings before anything is saved.
- [`src/components/code-scanner.tsx`](src/components/code-scanner.tsx): camera and photo scanning. The codes on medicine packs are tiny, so every other camera frame it zooms into the middle of the picture to give a small code more detail.
- [`src/lib/barcode-reader.ts`](src/lib/barcode-reader.ts): decodes the codes on the phone itself, using zxing compiled to WebAssembly. It only loads when someone starts scanning, and it is served from this site rather than a third-party server. No photo ever leaves the phone.
- [`src/lib/stock.ts`](src/lib/stock.ts) and [`src/lib/shops.ts`](src/lib/shops.ts): small pieces of code that save and load data, following the database rules above.
- [`src/lib/auth.ts`](src/lib/auth.ts): sign-in by email link. The shop owner types their email, gets a link, taps it, and is signed in.

### 4. Decisions and progress

- [`docs/decisions/`](docs/decisions/): eight short records explaining the important choices, each with the situation, the decision and what it means for the project.
- [`docs/log.md`](docs/log.md): a dated diary of every working session, including what went wrong and how it was fixed (for example, why a laptop webcam couldn't read the codes on packs).
- [`AGENTS.md`](AGENTS.md): the working rules for anyone, person or AI, who changes this code.

## Design decisions

- **Keep the logic separate.** All decisions live in `src/core`, away from screens and services, so they are quick to test and easy to move to a server later (ADR 0002).
- **The server has the final say.** The phone reads codes and shows results, but the database rules (and later, server functions) decide what is accepted.
- **Nothing is quietly changed.** Stock, alerts and replies are never edited or deleted. A mistake is corrected by adding a new record, so the history can always be trusted.
- **A person approves anything AI produces** before any shop is alerted, so an AI mistake can't send a false alarm (ADR 0006).
- **No personal data on the blockchain.** Only codes, statuses and times go to Solana, never names or phone numbers (ADR 0005).
- **Honest wording.** VeriRx says "No NAFDAC alert found for this batch", never "This drug is genuine", because it can't promise that.
- **Phones first.** Most users will be on a phone, so every screen is checked at 360 pixels wide, the size of a typical phone in Nigeria.

## Testing

Automated tests are small programs that check the real code gives the right answer. They run in seconds, so every change can be checked before it goes anywhere.

```bash
npm test             # 59 unit tests for src/core (Vitest)
npm run test:rules   # 18 database rules tests in the Firestore emulator (needs Java 25+ and firebase-tools)
npm run typecheck    # TypeScript checks the types across the whole project
npm run lint         # style and common mistakes
```

- **The unit tests use real pack data:** the Lofnac DataMatrix, the printed dates on Vatem-DS and Aceclomol, the RBCARE barcode, the Aceclomol QR code, and the Levofloxacin QR code that must be refused because it doesn't contain product details.
- **The rules tests try to break the database rules on purpose:** writing while signed out, creating a shop that claims to be verified, adding extra fields, faking timestamps, recording stock in someone else's name, and editing or deleting history. Each attempt must fail.
- **Every push runs everything automatically.** [GitHub Actions](.github/workflows/ci.yml) runs all of the above on every change to `main` and `dev`. The green badge at the top of this page shows the result.

## Field notes from real packs

What is actually printed on packs in Nigerian shops decides what VeriRx must be able to read. These are the packs checked so far:

| Pack | Made in | Code on the pack | Batch and expiry inside the code? |
| --- | --- | --- | --- |
| Lofnac suppositories | India | GS1 DataMatrix | Yes |
| Vatem-DS | Nigeria (Ilorin) | Sproxil scratch label only | No, printed only |
| Levofloxacin 500mg | India, for a Nigerian marketer | mPedigree scratch label, plus a QR code with the maker's own number | No, printed only |
| RBCARE 20mg | India, for a Nigerian marketer | Normal barcode (EAN-13) | No, printed only |
| Aceclomol | India, for a Nigerian marketer | QR code with the barcode number and product name | No, printed only |

Four of these five packs only print the batch number and expiry date as text. That is why reading the printed details from a photo is the next feature.

## Run it locally

You need [Node.js](https://nodejs.org) installed. Then:

```bash
git clone https://github.com/mudimurtala/verirx.git
cd verirx
npm ci        # installs the exact package versions in package-lock.json
npm run dev   # starts the app on your computer
```

Open http://localhost:5173. Use `localhost` rather than `127.0.0.1`, because Firebase sign-in only allows `localhost`. The camera also only works on `localhost` or an `https` address.

The Firebase settings in `src/lib/firebase.ts` are meant to be public; the protection comes from `firestore.rules`. To run your own copy, replace those settings with your own Firebase project, turn on email-link sign-in, and deploy the rules with `firebase deploy --only firestore:rules`.

## How this was built

- **Stack:** TanStack Start (React 19 and TypeScript), Vite, Tailwind CSS with shadcn/ui components, Firebase (sign-in and the Firestore database), zxing-wasm for reading codes, Solana web3.js, and Netlify for hosting.
- **How the work is done:** in small steps. Each change is planned, tested and checked on a phone-sized screen before it is pushed, and the reasons are written down in the log and decision records.
- **Tools:** I use AI as a pair programmer (Claude). I review, test and commit every change myself.

## Words used in this README

| Word | Meaning |
| --- | --- |
| NAFDAC | Nigeria's National Agency for Food and Drug Administration and Control, the drug regulator |
| Recall | An official notice to stop selling a batch of a product |
| Batch | A group of packs made at the same time, sharing one batch number printed on the box |
| PPMV | Patent and Proprietary Medicine Vendor, a licensed neighbourhood drug shop |
| GS1 | The global organisation that manages barcode standards |
| GTIN | The product's barcode number (the digits under a normal barcode) |
| DataMatrix | A small square code that can hold the barcode number, batch, expiry date and serial number together |
| Solana | A public blockchain: a shared record that anyone can read and nobody can quietly change |
| Firestore | Google's database service that VeriRx stores its data in |
| CI | Continuous integration: the automatic checks that run on every change |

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

1. Read the printed batch, dates and NAFDAC number from a photo, with the shop confirming every field before saving.
2. Turn NAFDAC recall notices into structured rules, each approved by a person.
3. Match rules to shop stock and send WhatsApp alerts, with shops replying "Removed", "Not in my shop" or "Need help".
4. Record on Solana when each alert went out and when each shop replied, first with Solana's Memo program, then with a small program of our own (Anchor).
5. A trial with real shops, then Yoruba and Hausa.

## Acknowledgments

Thanks to MLH for the 100 Days of Solana challenge and the Solana microgrant, and for consistently pushing builders like me past what feels comfortable.
