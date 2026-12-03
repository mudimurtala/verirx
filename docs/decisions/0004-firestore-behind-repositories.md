# 0004. Firestore as the database, behind repositories

- Date: 2026-11-30
- Status: Accepted

## Context

Firestore project `verirx-7c0b0` already exists and is familiar. The data model (shops, members, stock, alerts, matches, outbox, audit log) fits documents well at pilot scale.

## Decision

Use Firestore, accessed only through repository adapters that implement the `src/core` ports. Security rules live in Git (`firestore.rules`) and are deployed with the Firebase CLI, never edited only in the console. Rules deny by default; sensitive writes go through the server with the Admin SDK.

## Consequences

- Fast to build with tools already known.
- Matching queries need composite indexes, kept in `firestore.indexes.json`.
- A move to Postgres later replaces the repositories, not the core.
