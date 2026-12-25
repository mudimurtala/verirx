import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MarqueeStrip } from "@/components/marquee-strip";
import { Reveal } from "@/components/reveal";
import { FloatingShapes } from "@/components/floating-shapes";
import { btnGhost, btnSizes, btnSolid } from "@/lib/button-styles";

const TITLE = "VeriRx: making sure drug recalls reach the shelf";
const DESCRIPTION =
  "Nigerian pharmacies and drug stores record the batches they receive. When NAFDAC recalls one, VeriRx alerts the shops that hold it and keeps a public record on Solana.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: Landing,
});

const STEPS = [
  {
    n: "01",
    title: "Record stock as it arrives",
    body: "Scan the square code, barcode or QR code on the pack, take a photo, or type the batch and expiry printed on it. It works with the codes packs already carry. No new stickers.",
  },
  {
    n: "02",
    title: "Match recalls to the shelf",
    body: "NAFDAC recall notices are read, checked by a person, and matched to the batches each shop holds, using the NAFDAC number, barcode and batch number.",
  },
  {
    n: "03",
    title: "Alert, act and prove it",
    body: "Shops that hold a recalled batch get a WhatsApp alert and mark it removed. Each step leaves a timestamped record on Solana that anyone can check.",
  },
];

const WORKING = [
  "Shop sign-in and shop setup",
  "Receiving stock by camera, photo, scanner or typing",
  "Expiry warnings and checks on every entry",
  "Security rules tested on every change",
];

const NEXT = [
  "Reading printed batch, dates and NAFDAC number from a photo",
  "NAFDAC recall matching with a person reviewing each alert",
  "WhatsApp alerts to shops",
  "Proof of alerts and actions on Solana",
];

function Landing() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-accent/15 blur-[140px]" />
          <FloatingShapes />
          <div className="relative z-10 mx-auto max-w-5xl px-6 pt-14 pb-16 text-center sm:pt-24 sm:pb-20 md:pt-32 md:pb-28">
            <span className="inline-flex animate-[rise_0.7s_cubic-bezier(0.22,1,0.36,1)_both] items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1.5 text-[11px] font-medium tracking-wider whitespace-nowrap text-accent uppercase sm:text-xs">
              <span aria-hidden="true" className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              <span className="sm:hidden">For Nigerian pharmacies</span>
              <span className="hidden sm:inline">For Nigerian pharmacies and drug stores</span>
            </span>
            <h1 className="text-gradient-accent mt-6 animate-[rise_0.8s_cubic-bezier(0.22,1,0.36,1)_0.08s_both] text-4xl sm:mt-8 leading-[1.05] font-bold md:text-6xl">
              When NAFDAC recalls a drug, it should leave the shelf.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl animate-[rise_0.8s_cubic-bezier(0.22,1,0.36,1)_0.16s_both] text-base leading-relaxed text-muted-foreground sm:text-lg">
              Recall notices go out, but many shops never hear about them. VeriRx keeps track of the
              batches each shop receives, tells the shops that hold a recalled batch, and keeps a
              public record of when they were told and when they acted.
            </p>
            <div className="mt-8 flex animate-[rise_0.8s_cubic-bezier(0.22,1,0.36,1)_0.24s_both] sm:mt-10 flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/shop"
                className={`glow-accent w-full sm:w-auto ${btnSolid} ${btnSizes.lg}`}
              >
                <span className="sm:hidden">Set up my shop</span>
                <span className="hidden sm:inline">I run a pharmacy or drug store</span>
              </Link>
              <Link to="/verify" className={`w-full sm:w-auto ${btnGhost} ${btnSizes.lg}`}>
                Check a batch
              </Link>
            </div>
          </div>
        </section>

        <MarqueeStrip />

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
          <Reveal>
            <h2 className="max-w-2xl text-3xl font-bold sm:text-4xl md:text-5xl">How it works</h2>
            <p className="mt-3 max-w-xl text-muted-foreground md:mt-4">
              From the delivery at the shop door to the recall notice.
            </p>
          </Reveal>

          {/* Phones: a numbered timeline reads better than a stack of cards. */}
          <ol className="mt-10 md:hidden">
            {STEPS.map((step, i) => (
              <li key={step.n} className="relative pb-10 pl-16 last:pb-0">
                {i < STEPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-12 bottom-1 left-[1.4rem] w-px bg-gradient-to-b from-accent/50 to-border"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="font-display absolute top-0 left-0 flex h-11 w-11 items-center justify-center rounded-full border border-accent/40 bg-accent/10 text-sm font-bold text-accent"
                >
                  {step.n}
                </span>
                <Reveal delay={i * 100}>
                  <h3 className="pt-2 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </Reveal>
              </li>
            ))}
          </ol>

          <div className="mt-14 hidden gap-6 md:grid md:grid-cols-3">
            {STEPS.map((step, i) => (
              <Reveal key={step.n} delay={i * 120}>
                <div className="h-full rounded-3xl border border-border bg-surface/60 p-8 transition-all duration-300 hover:-translate-y-1 hover:border-accent/40">
                  <span className="font-display text-sm font-bold text-accent">{step.n}</span>
                  <h3 className="mt-4 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="border-y border-border/70 bg-surface/20">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <Reveal>
              <h2 className="text-3xl font-bold md:text-4xl">Where VeriRx stands</h2>
              <p className="mt-4 max-w-xl text-muted-foreground">
                Built in the open and tested with real packs from Nigerian shops.
              </p>
            </Reveal>
            <div className="mt-8 grid gap-4 md:mt-10 md:grid-cols-2 md:gap-6">
              <StatusList title="Working now" items={WORKING} done />
              <StatusList title="Coming next" items={NEXT} />
            </div>
          </div>
        </section>

        <section className="px-4 py-16 sm:px-6 md:py-24">
          <Reveal>
            <div className="relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-accent/25 bg-gradient-to-b from-accent/15 via-surface/60 to-surface/40 px-6 py-12 text-center sm:px-10 md:py-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-accent/25 blur-3xl"
              />
              <div className="relative">
                <h2 className="text-3xl font-bold sm:text-4xl md:text-5xl">
                  Run a pharmacy or PPMV?
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                  Set up your shop in two minutes and start recording the batches you receive.
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    to="/shop"
                    className={`glow-accent w-full sm:w-auto ${btnSolid} ${btnSizes.lg}`}
                  >
                    Set up my shop
                  </Link>
                  <Link to="/verify" className={`w-full sm:w-auto ${btnGhost} ${btnSizes.lg}`}>
                    Check a batch
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function StatusList({ title, items, done }: { title: string; items: string[]; done?: boolean }) {
  return (
    <Reveal>
      <div className="h-full rounded-3xl border border-border bg-surface/60 p-6 md:p-8">
        <h3 className="text-lg font-semibold">{title}</h3>
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item} className="flex gap-3 text-sm text-muted-foreground">
              <span
                aria-hidden="true"
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${done ? "bg-accent" : "border border-muted-foreground"}`}
              />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}
