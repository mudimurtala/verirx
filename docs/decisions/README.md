# Decision records (ADRs)

One file per decision that is hard to undo. Each says what we decided, why, and what it costs us. Never rewrite an old ADR; if a decision changes, add a new one that supersedes it and update the status line of the old one.

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](0001-recall-reaches-the-shelf.md) | Pivot to "recall reaches the shelf" for pharmacies | Accepted |
| [0002](0002-ports-and-adapters.md) | Pure `src/core`, infrastructure behind interfaces | Accepted |
| [0003](0003-hosting-on-netlify.md) | Web app, API and scheduled jobs on Netlify | Accepted |
| [0004](0004-firestore-behind-repositories.md) | Firestore as the database, behind repositories | Accepted |
| [0005](0005-on-chain-scope.md) | Only hashes, statuses and times on Solana | Accepted |
| [0006](0006-human-review-of-ai-alerts.md) | A person approves every AI-drafted alert | Accepted |
| [0007](0007-whatsapp-sign-in.md) | WhatsApp one-time codes for shops, TOTP for admins | Accepted |
| [0008](0008-own-whatsapp-number.md) | VeriRx gets its own WhatsApp number | Accepted |

Template for a new one:

```markdown
# NNNN. Title

- Date: YYYY-MM-DD
- Status: Proposed | Accepted | Superseded by NNNN

## Context
## Decision
## Consequences
```
