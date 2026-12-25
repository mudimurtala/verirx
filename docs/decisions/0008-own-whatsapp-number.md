# 0008. VeriRx gets its own WhatsApp number

- Date: 2026-11-30
- Status: Accepted

## Context

ShopPilot already has a WhatsApp Business number. Sharing it would mix two products, two audiences and two sets of message templates, and a quality problem on one would hurt the other.

## Decision

VeriRx registers its own number on the Meta Cloud API with its own templates (alert, reminder, sign-in code). Until approval, the demo uses Meta's test number, which can message up to 5 registered recipients.

## Consequences

- Needs a SIM that has never been used on WhatsApp, and Meta business verification.
- Approval takes time, so it starts in week 1.

## Update (2026-12-04)

Set up done: a separate VeriRx business portfolio and VeriRx Meta app, using Meta's test number. ShopPilot's verified portfolio and number are untouched. A real SIM is added in January for the pilot; full business verification waits until VeriRx is registered as a business. Templates `recall_alert_v1` and `recall_reminder_v1` submitted for review.
