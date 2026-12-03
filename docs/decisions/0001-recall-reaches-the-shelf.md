# 0001. Pivot to "recall reaches the shelf" for pharmacies

- Date: 2026-11-30
- Status: Accepted (replaces the manufacturer-register direction used for the grant application)

## Context

The grant demo let a manufacturer register a batch on Solana so anyone could verify it. Research in Nov 2026 showed this space is crowded in Nigeria: NAFDAC's MAS scratch codes (Sproxil, PharmaSecure, mPedigree and others), Chekkit (blockchain, QR, USSD), RxAll (scanners), NAFDAC's own Greenbook and Scan2Verify app, and GS1 traceability rules that become mandatory in 2027. Their shared weakness is that patients rarely verify, and getting manufacturers on board is slow.

What nobody does: when NAFDAC publishes a recall or counterfeit alert, it is a web post. Nothing turns it into data and pushes it to the small shops that actually hold the affected batch, and nothing records whether they acted.

## Decision

VeriRx serves pharmacies and patent medicine stores first. Shops record stock on arrival (scan the GS1 DataMatrix when present, or photograph the printed NAFDAC number, batch and dates). VeriRx turns NAFDAC alerts into structured rules, matches them to shop stock, alerts the shop on WhatsApp, and records on Solana when the alert was published and when the shop responded. Patients get a free batch lookup and can see a shop's public response record.

## Consequences

- We don't print stickers or need manufacturers to sign up, which removes the slowest dependency.
- We must support two ways in: barcode scanning and photo reading, because many local packs carry no DataMatrix yet.
- The legacy register and verify pages stay online as a demo only. No new work goes into them.
- Success is measured with real shops (alerts matched, time to removal), not page views.
