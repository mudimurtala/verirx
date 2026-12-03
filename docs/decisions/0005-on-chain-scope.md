# 0005. Only hashes, statuses and times on Solana

- Date: 2026-11-30
- Status: Accepted

## Context

A blockchain can't forget. Shop names, phone numbers and stock are private business data, and Nigeria's Data Protection Act 2023 applies. What the chain is good for here is proving when something was recorded and that nobody changed it afterwards.

## Decision

On chain we store only: alert ID, category, SHA-256 hashes of the source text and approved rule, publish time and publisher; retractions; a pseudonymous shop ID (a hash) with its verified flag; and acknowledgements as a status code plus a salted commitment hash and a time. Everything else stays off chain.

Rollout: a `ChainAnchor` port, first implemented with the Memo program (already working), then with the Anchor program `verirx_registry` behind the same port. Devnet until after the pilot and a security review. The backend relayer signs and pays, so shops need no wallet.

## Consequences

- Anyone can check an alert wasn't changed after publishing by hashing the stored text.
- Nobody can tell from the chain which shop held a bad batch; a shop can reveal its own details by sharing the salt.
- The relayer is trusted to write what shops reported. The WhatsApp message ID inside the commitment backs that up; passkey wallets for shops can remove this trust later.
