# 0007. WhatsApp one-time codes for shops, TOTP for admins

- Date: 2026-11-30
- Status: Accepted (amended 2026-12-04)

## Context

Shop staff live on WhatsApp. SMS codes cost more and are less reliable. Admin and reviewer accounts can publish alerts, so they need stronger protection.

## Decision

Shop staff sign in with a 6-digit code sent through a WhatsApp authentication template. The server verifies it and issues a Firebase custom token. Codes expire after 5 minutes, attempts are capped, and requests are rate-limited per number. Admins and reviewers use Firebase Auth with TOTP two-factor, and roles are stored in custom claims. Until the WhatsApp template is approved, an email sign-in link is the fallback.

## Consequences

- Sign-in depends on Meta approving the template; the email fallback covers the gap.
- No passwords to leak or reset for shop staff.

## Amendment (2026-12-04)

Meta refused the authentication template on the unverified test account ("This WhatsApp business account does not have permission to create message template"). Sign-in therefore starts from the shop's side: the sign-in page opens WhatsApp with a ready-made message to VeriRx, and the webhook replies in that chat with the 6-digit code. Replies within 24 hours of a customer's message need no template and cost nothing, and the message itself proves the person controls that number. Same rules apply: 5-minute expiry, capped attempts, rate limits. The email sign-in link stays as the fallback until the webhook exists (week 3).
