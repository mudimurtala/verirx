# 0003. Web app, API and scheduled jobs on Netlify

- Date: 2026-11-30
- Status: Accepted

## Context

The site already deploys on Netlify. The new design needs an API, a WhatsApp webhook, a feed poller (every 30 minutes) and an outbox worker (every minute). Firebase Cloud Functions need the paid Blaze plan, and the AWS account belongs to ShopPilot, which should stay separate.

## Decision

Keep the web app on Netlify and run the API and jobs as Netlify Functions, with Netlify Scheduled Functions for the poller and the outbox worker.

## Consequences

- One platform, one deploy, free tier for the pilot.
- Functions have short time limits, so long work is split into small outbox jobs.
- Because of ADR 0002, moving to AWS Lambda or ECS later only means new adapters and entry points.
- Open: confirm free-plan limits and the billing card issue don't block scheduled functions.
