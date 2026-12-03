import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { btnGhost, btnSizes, btnSolid } from "@/lib/button-styles";

const TITLE = "Manufacturer demo paused | VeriRx";
const DESCRIPTION =
  "The VeriRx manufacturer register demo is paused while VeriRx is rebuilt to help pharmacies act on NAFDAC recalls.";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: RegisterPage,
});

// The original wallet-based register flow lives in
// src/components/register-flow.client.tsx and is kept for reference.
// It is no longer loaded here because Firestore now blocks writes to the
// legacy "batches" collection (see docs/log.md, 2026-12-03, and ADR 0001).

function RegisterPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
        <h1 className="text-3xl font-bold sm:text-4xl">Manufacturer demo paused</h1>
        <div className="mt-8 rounded-3xl border border-border bg-surface/60 p-5 sm:p-8">
          <p className="text-base">
            This page let manufacturers record a drug batch on Solana. It was the first version of
            VeriRx, built for the MLH x Solana microgrant.
          </p>
          <p className="mt-4 text-base">
            VeriRx is now being rebuilt to make sure NAFDAC recalls and counterfeit alerts reach the
            pharmacies and drug stores holding the affected batch, with a public record on Solana of
            when each shop acted.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Batches registered during the demo can still be checked on the verify page.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/verify"
              className={`${btnSolid} ${btnSizes.md} w-full sm:w-auto`}
            >
              Verify a demo batch
            </Link>
            <a
              href="https://github.com/mudimurtala/verirx"
              target="_blank"
              rel="noopener noreferrer"
              className={`${btnGhost} ${btnSizes.md} w-full sm:w-auto`}
            >
              Follow on GitHub
            </a>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
