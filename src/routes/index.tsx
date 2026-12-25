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
          <div className="relative z-10 mx-auto max-w-5xl px-6 pt-24 pb-20 text-center md:pt-32 md:pb-28">
            <span className="inline-flex animate-[rise_0.7s_cubic-bezier(0.22,1,0.36,1)_both] items-center gap-2 rounded-full border border-border bg-surface/60 px-4 py-1.5 text-xs tracking-wide text-muted-foreground uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              For Nigerian pharmacies and drug stores
            </span>
            <h1 className="text-gradient-accent mt-8 animate-[rise_0.8s_cubic-bezier(0.22,1,0.36,1)_0.08s_both] text-4xl leading-[1.05] font-bold md:text-6xl">
              When NAFDAC recalls a drug, it should leave the shelf.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl animate-[rise_0.8s_cubic-bezier(0.22,1,0.36,1)_0.16s_both] text-lg text-muted-foreground">
              Recall notices go out, but many shops never hear about them. VeriRx keeps track of the
              batches each shop receives, tells the shops that hold a recalled batch, and keeps a
              public record of when they were told and when they acted.
            </p>
            <div className="mt-10 flex animate-[rise_0.8s_cubic-bezier(0.22,1,0.36,1)_0.24s_both] flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/shop"
                className={`glow-accent w-full sm:w-auto ${btnSolid} ${btnSizes.lg}`}
              >
                I run a pharmacy or drug store
              </Link>
              <Link to="/verify" className={`w-full sm:w-auto ${btnGhost} ${btnSizes.lg}`}>
                Check a batch
              </Link>
            </div>
          </div>
        </section>

        <MarqueeStrip />

        <section className="mx-auto max-w-6xl px-6 py-24">
          <Reveal>
            <h2 className="max-w-2xl text-4xl font-bold md:text-5xl">How it works</h2>
            <p className="mt-4 max-w-xl text-muted-foreground">
              From the delivery at the shop door to the recall notice.
            </p>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <Reveal key={step.n} delay={i * 120}>
                <div className="h-full rounded-2xl border border-border bg-surface/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-accent/40 md:rounded-3xl md:p-8">
                  <span className="font-display text-sm font-bold text-accent">{step.n}</span>
                  <h3 className="mt-4 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="border-y border-border/70 bg-surface/20">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <Reveal>
              <h2 className="text-3xl font-bold md:text-4xl">Where VeriRx stands</h2>
              <p className="mt-4 max-w-xl text-muted-foreground">
                Built in the open and tested with real packs from Nigerian shops.
              </p>
            </Reveal>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <StatusList title="Working now" items={WORKING} done />
              <StatusList title="Coming next" items={NEXT} />
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden px-6 py-24 text-center">
          <FloatingShapes />
          <div className="relative z-10 mx-auto max-w-4xl">
            <Reveal>
              <h2 className="text-4xl font-bold md:text-5xl">Run a pharmacy or PPMV?</h2>
              <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                Set up your shop in two minutes and start recording the batches you receive.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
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
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function StatusList({ title, items, done }: { title: string; items: string[]; done?: boolean }) {
  return (
    <Reveal>
      <div className="h-full rounded-2xl border border-border bg-surface/60 p-6 md:rounded-3xl md:p-8">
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
