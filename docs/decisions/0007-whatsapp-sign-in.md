# 0007. WhatsApp one-time codes for shops, TOTP for admins

- Date: 2026-11-30
- Status: Accepted

## Context

Shop staff live on WhatsApp. SMS codes cost more and are less reliable. Admin and reviewer accounts can publish alerts, so they need stronger protection.

## Decision

Shop staff sign in with a 6-digit code sent through a WhatsApp authentication template. The server verifies it and issues a Firebase custom token. Codes expire after 5 minutes, attempts are capped, and requests are rate-limited per number. Admins and reviewers use Firebase Auth with TOTP two-factor, and roles are stored in custom claims. Until the WhatsApp template is approved, an email sign-in link is the fallback.

## Consequences

- Sign-in depends on Meta approving the template; the email fallback covers the gap.
- No passwords to leak or reset for shop staff.
