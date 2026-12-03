# 0006. A person approves every AI-drafted alert

- Date: 2026-11-30
- Status: Accepted

## Context

NAFDAC alerts are free text with tables and varying formats. AI can turn them into structured rules quickly, but a wrong rule could tell shops to remove good stock or miss a bad batch. The text is also untrusted input that could contain prompt injection.

## Decision

The extractor model gets no tools and must return JSON matching a schema, which is validated. Its output is only a draft. A reviewer with two-factor sign-in compares it with the source and approves, edits or rejects it. Only approved alerts trigger matching, messages or chain writes. The model name and prompt version are stored with every draft. Later, publishing will need two reviewers.

## Consequences

- Alerts go out minutes after a reviewer sees them, not instantly. Accepted for accuracy.
- A reviewer must be reachable; the poller pings them on WhatsApp.
