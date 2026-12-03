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
