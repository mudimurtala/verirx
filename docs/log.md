# VeriRx log

Newest first. One entry per working session: what changed, what was decided, where things stopped.

## PAUSED HERE: resume the build at week 2, step 2c

The build is paused from Dec 24 to Dec 30 2026 while VeriRx is prepared as the code sample for the MLH Fellowship (Spring 2027) application.

- Last build commit before the pause: `1e7828e` (camera scan fix). Steps 2a (receive stock) and 2b (camera and photo scanning) are done and pushed.
- Resume with **step 2c: read the printed batch, dates and NAFDAC number from a photo** (an AI vision service behind a Netlify function, key kept server side, the shop confirms every field before saving). First decision on resuming: which vision provider, and how to store its key.
- After 2c: merge to `main` at the end of week 2 and test the camera on a phone, then week 3 (alerts and matching).
- Grant deadline: 4 weeks from the day the first $500 lands (MLH email of Dec 23).

## 2026-12-25 (merged to main; first phone test)

- `dev` merged into `main`; the live site now runs the recall flow. Repository "About" text and topics updated on GitHub.
- First test on a real phone at verirx.netlify.app: camera scanning read RBCARE and Aceclomol instantly, and "Use a photo" worked. Sign-in and saving worked.
- Problem found: the expiry and manufacture date fields opened the number pad, which has no slash on many Android keyboards, and "102028" typed without a slash was refused. Fixed both ways: the date fields now open the normal keyboard, and dates typed as digits only are understood (MMYY, MMYYYY or DDMMYY, DDMMYYYY). 4 new tests (59 in total).

## 2026-12-25 (MLH Fellowship prep, part 4: phone design pass)

- Mudi reviewed the phone layout and asked for a better design, not just a fit. Changes, all checked at 360px and 1440px:
  - Mobile menu: a solid full-width panel with large tap rows and a "Set up my shop" button, instead of a small see-through box over the page. Closes with Escape.
  - Hero: the badge is a single line on phones ("For Nigerian pharmacies", with a live dot), tighter spacing, and the main button reads "Set up my shop" on phones so it doesn't wrap.
  - How it works: on phones the three steps are a numbered timeline joined by a line; desktop keeps the three cards.
  - Section spacing reduced on phones (64px instead of 96px). The closing call to action sits in a soft green card.
  - Footer: logo and tagline with round email, phone and GitHub buttons; "Product" and "Project" link columns side by side on phones; a bottom bar with "Built in Ilorin, Nigeria" and the devnet notice.
- The GitHub repository "About" text still described the old manufacturer idea; new text and topics drafted for Mudi to set.

## 2026-12-25 (MLH Fellowship prep, part 3: plainer README, layout pass)

- README reworded so non-technical readers can follow it too: what NAFDAC, a recall and a PPMV are, a plain "How VeriRx solves it" section, plain descriptions for each file in the code tour, an explanation of tests and CI, and a short glossary. The starter template line was removed at Mudi's request; the stack line names shadcn/ui.
- Layout pass on every page at 360px and 1440px with screenshots (signed-in screens checked with sample data). No sideways scrolling anywhere. Changes: more usable width on phones (page padding 16px instead of 24px on shop, receive, sign-in and demo pages), a larger "Back to your shop" link with an arrow.
- Navigation now matches the recall direction: Home, For shops, Check a batch, with "Set up my shop" as the header button. The paused manufacturer page moved to the footer as "Original grant demo".
- The "Check a batch" page is now honest about being the original demo: it explains it only covers demo batches on Solana devnet, offers two real demo batches to try (VRX-1910-AB in date, VRX-1880-AB expired), drops the "Scan QR" button that did nothing, and no longer says "Verified genuine" or tells people not to take a medicine whose batch isn't in the demo.

## 2026-12-25 (MLH Fellowship prep, part 2: README)

- README rewritten for reviewers: the problem, an honest "working now / coming next" table, a ten-minute code tour of `src/core`, the rules and the receive flow, design decisions, testing, field notes from the five real packs, how to run it, and how it was built (Lovable starter for the first UI, AI pair programming, every change reviewed and tested). The personal story is kept and now explains the change of direction. The old grant demo video sits in a fold-out at the end.
- Bug found while checking the README against the code: printed dates with a spaced dash, like Aceclomol's "FEB - 2029", were not read. `parsePrintedDate` now accepts spaced separators and full month names. 4 new tests (55 in total).

## 2026-12-24 (MLH Fellowship prep, part 1: tidy and CI)

- Landing page rewritten for the recall direction, with an honest "Where VeriRx stands" section (working now and coming next) instead of the placeholder stats. The scrolling strip now lists what VeriRx reads (DataMatrix, barcodes, QR codes, printed details) instead of regulator names that implied endorsements.
- Removed Lovable leftovers (`lovable-error-reporting.ts`) and the unused stat counter and typewriter components.
- Lint now passes with no errors (prettier fixes, `.netlify` build output ignored). Added `npm run typecheck`.
- GitHub Actions CI (`.github/workflows/ci.yml`) runs on every push to `main` and `dev`: typecheck, lint, unit tests and build, plus the Firestore rules tests with the emulator in a second job.
- First CI run: the main job passed, the rules job failed because the latest firebase-tools needs Java 25 (the workflow had Java 21). Fixed by using Java 25, and moved the GitHub actions to their current major versions to clear the Node 20 deprecation warnings.

## 2026-12-24 (week 2, step 2b: camera scanning)

- Field check in Daura of 3 more packs, all made in India for Nigerian marketers: Levofloxacin (Surmount for PKN, mPedigree scratch label plus a QR holding a private 14-digit number that fails the GTIN check), RBCARE (EAN-13 8904181403891, product only), Aceclomol (QR holding GTIN 8908011059418 and the product name). None carries batch or expiry in a code; those are printed only. So reading printed text from a photo (step 2c) matters more than scanning for most local packs.
- `/shop/receive` can now scan with the phone camera or read a photo: GS1 DataMatrix (fills barcode, batch, expiry, serial), ordinary barcodes and QR codes (fill the barcode number, and the product name when the QR carries it), and GS1 Digital Link addresses. Codes that carry nothing useful (like the Levofloxacin QR) get a clear message and change nothing. The USB scanner box uses the same rules.
- Decoding runs on the phone with `zxing-wasm` (about 420 KB gzipped, loaded only when someone scans, served from our own site rather than a CDN). Nothing is uploaded.
- `src/core/codes.ts` decides what a code means (`interpretCode`, `bestCode`); 10 new tests using the real codes from these packs (51 in total). Tested in a headless browser with the real pack photos and a fake camera feed: RBCARE and Aceclomol read by photo and camera, DataMatrix fills batch and expiry, Levofloxacin's QR is refused.
- The camera needs a secure address, so it works on `localhost` and on the live site, not on a plain LAN address.
- First real test on the laptop: "Use a photo" read Aceclomol at once (name and barcode filled, then batch, dates and NAFDAC number typed and saved), but live scanning with the laptop webcam read nothing. Cause: these codes are tiny (the Aceclomol QR is dense, the RBCARE barcode short) and a fixed-focus laptop webcam can't make them sharp up close. Tests on the real photos showed reading fails once a code drops below about 3 pixels per line or gets slightly blurry. Fix: decode at full camera resolution, alternate with a full-detail read of the middle of the frame, ask phones for continuous focus, and after 8 seconds suggest taking a close photo instead. Phones with autofocus are the real target; to be tested on the live site.

## 2026-12-24 (week 2, step 2a: receive stock)

- Back after a break. Laptop was wiped and set up fresh (Ubuntu 26.04, Node via nvm, npm 11, Java 25). The newer npm needed the lockfile regenerated; `.firebase/` added to `.gitignore`. All 33 unit tests and 12 rule tests passed on the new setup.
- MLH changed the deadline: 4 weeks from the day the first payment lands, replacing Dec 31. First payment is in process through Ramp.
- `/shop/receive`: record a batch as it arrives. A USB or Bluetooth scanner can read the pack's DataMatrix into the scan box (fills barcode, batch, expiry, serial); otherwise type product name, batch, expiry, optional manufacture date, NAFDAC number and quantity. A confirm screen shows the cleaned values and warnings (expired, expires within 3 months, no expiry, no NAFDAC number or barcode) before saving.
- `/shop` now shows "Your stock" with the latest 50 batches and a "Receive stock" button. Expired batches are marked.
- Stock rules in `src/core/stock.ts` (zod, 8 new tests, 41 in total) and again in `firestore.rules` under `shops/{shopId}/stock`: members only, always "active", stamped with who recorded it and the server time, exact field list and formats, no edits or deletes from the browser (append-only). 6 new rule tests (18 in total). Rule tests still can't run in the build workspace (emulator download blocked), so they run on the laptop.
- Next: phone camera scanning (step 2b), then reading printed packs from a photo.

## 2026-12-04 (week 2, step 1: sign-in and shop setup)

- Shop sign-in with an email link (`/signin`, `/signin-complete`), no passwords. Uses Firebase Auth; the email is remembered on the device so the link finishes in one tap.
- `/shop`: create your shop (name, type, optional licence number, address, LGA, state, WhatsApp number) or see its summary and verification status. "For shops" added to the menu.
- Shop rules live in `src/core/shop.ts` (zod, 8 new tests, 33 in total) and are enforced again in `firestore.rules`: a signed-in user can create exactly one shop, owned by them, always unverified, written together with its owner record and the user's pointer in one batch. Nobody can join an existing shop, edit it from the browser, or mark it verified.
- Firestore rule tests in `tests/rules/` (12 cases) run against the local emulator with `npm run test:rules` (needs Java and the Firebase CLI). They couldn't run in the build workspace because the emulator download is blocked there.

## 2026-12-04

- WhatsApp: new VeriRx business portfolio and Meta app with the test number; Hello World test message received. Submitted `recall_alert_v1` and `recall_reminder_v1` (Utility, English). The authentication template was refused on the unverified test account, so sign-in now starts from the shop's side (ADR 0007 amended).
- Built `src/core`: GTIN check digits, GS1 DataMatrix parser, printed date reader (Nigerian day-first formats), batch and NAFDAC number normalising, product name keys, the matcher with exact, strong and possible confidence, and the ports (interfaces). 25 Vitest tests, using the real Lofnac and Vatem-DS packs as test cases.
- Added Vitest 5 (`npm test`), with its own `vitest.config.ts` so tests don't load the TanStack Start or Netlify plugins. Lockfile regenerated, `npm ci` works again.

## 2026-12-03 (step 2)

- Working on a long-lived `dev` branch from now on; `main` only gets merges at milestones so Netlify builds (about 15 credits each) stay rare.
- Firestore rules now live in Git (`firestore.rules`, `firebase.json`, `.firebaserc`). Deny by default; legacy `batches` is read-only.
- Register page replaced with a "manufacturer demo paused" notice. The old flow stays in `src/components/register-flow.client.tsx` for reference.
- Mobile pass at 360px on home, register and verify: no sideways scroll on any page. Fixed the header "Verify a product" button that crowded the menu on phones (its `inline-flex` overrode `hidden`), full-width stacked buttons on the register page, footer email on one line, padding on the copyright line. Footer tagline and nav label updated for the new direction.
- Netlify branch deploys and deploy previews set to None, so only `main` builds.

## 2026-12-03 (step 1)

- Week 1 started (2 days later than planned; the plan shifts by 2 days and the Dec 31 deadline stays).
- Added AGENTS.md, CLAUDE.md, ADRs 0001 to 0008 and this log.
- Found that Firestore rules live only in the Firebase console, not in Git. Next step: put them in `firestore.rules`, lock public writes on `batches`, and mark the register page as a paused legacy demo.

## 2026-11-30

- Research done: Nigerian competitors (MAS providers, Chekkit, RxAll, NAFDAC Greenbook and Scan2Verify), GS1 traceability rules (mandatory 2027), NAFDAC's Recalls and Alerts RSS feed (works, but no new posts on the site since 19 Aug 2026).
- Field check: imported Lofnac 100 carries a GS1 DataMatrix (GTIN, serial, batch U3ACF024, exp 03/2029); Ilorin-made Vatem-DS has only a Sproxil scratch label and printed details.
- Decided the new direction (ADR 0001) and wrote the architecture doc "VeriRx Architecture: Recall Reaches the Shelf".

## 2026-11-16

- Selected for the $1,000 MLH x Solana microgrant. Build window ends Dec 31 2026. Deliverables: public repo, live app, 2 to 3 minute demo, DEV post, LinkedIn and X posts mentioning MLH and Solana.

## Open items

- [x] Move Firestore rules into Git and lock writes on `batches`
- [x] VeriRx WhatsApp test number set up; alert and reminder templates submitted (sign-in template not possible on the test account, see ADR 0007)
- [ ] Check that `recall_alert_v1` and `recall_reminder_v1` are approved
- [ ] Field check of 8 to 10 more packs at a pharmacy (6 done so far: Lofnac, Vatem-DS, Levofloxacin, RBCARE, Aceclomol; looking for more with a DataMatrix)
- [x] Build `src/core` with Vitest tests (Lofnac as test case one)
- [ ] 71 npm audit warnings (was 63 before the npm 11 lockfile) from packages the starter template brought in; review in one focused step before the January pilot (never `npm audit fix --force`)
- [x] Lint passes with no errors (fixed Dec 24)
- [x] Removed leftover `src/lib/lovable-error-reporting.ts`
- [x] Landing page rewritten for the recall direction, no placeholder stats
- [x] `package-lock.json` back in sync (`npm ci` works)
- [ ] Confirm Netlify free plan supports scheduled functions with the current billing setup
