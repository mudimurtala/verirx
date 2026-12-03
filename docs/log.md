# VeriRx log

Newest first. One entry per working session: what changed, what was decided, where things stopped.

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
- [ ] Register the VeriRx WhatsApp number and submit 3 templates
- [ ] Field check of 8 to 10 more packs at a pharmacy
- [ ] Build `src/core` with Vitest tests (Lofnac as test case one)
- [ ] Remove leftover `src/lib/lovable-error-reporting.ts`
- [ ] Landing page shows Lovable placeholder stats (for example "128K batches registered") and the old manufacturer story; rewrite it for the recall direction with real numbers only
- [ ] `package-lock.json` is out of sync with `package.json` (`npm ci` fails: missing @emnapi/runtime); run `npm install` and commit the lockfile
- [ ] Confirm Netlify free plan supports scheduled functions with the current billing setup
