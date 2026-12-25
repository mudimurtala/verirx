import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { verifyBatch, type VerifyResult } from "@/lib/batch-index";
import { FloatingShapes } from "@/components/floating-shapes";
import { btnSizes, btnSolid } from "@/lib/button-styles";

const TITLE = "Check a demo batch | VeriRx";
const DESCRIPTION =
  "Look up a batch recorded in the original VeriRx demo on Solana devnet. No account needed.";

/** Real records from the original grant demo, so visitors can try the check. */
const DEMO_BATCHES = [
  { id: "VRX-1910-AB", note: "in date" },
  { id: "VRX-1880-AB", note: "expired" },
];

export const Route = createFileRoute("/verify")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: VerifyPage,
});

function VerifyPage() {
  const [batchId, setBatchId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);

  const check = async (id: string) => {
    if (!id.trim()) return;
    setLoading(true);
    setResult(null);
    const res = await verifyBatch(id);
    setResult(res);
    setLoading(false);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void check(batchId);
  };

  const tryDemo = (id: string) => {
    setBatchId(id);
    void check(id);
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="relative overflow-hidden px-4 py-10 sm:px-6 sm:py-16">
        <FloatingShapes />
        <div className="relative z-10 mx-auto max-w-3xl">
          <h1 className="text-3xl font-bold sm:text-4xl">Check a demo batch</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            This looks up batches recorded in the first version of VeriRx, where a manufacturer
            wrote each batch to Solana (devnet, the test network). No account needed.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Checking any batch against NAFDAC recall notices comes with the alerts feature.
          </p>

          <form
            onSubmit={onSubmit}
            className="mt-8 flex flex-col gap-3 rounded-3xl border border-border bg-surface/60 p-4 sm:flex-row"
          >
            <input
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              placeholder="e.g. VRX-1910-AB"
              aria-label="Batch ID"
              autoCapitalize="characters"
              spellCheck={false}
              className="min-w-0 flex-1 rounded-xl bg-surface-2/60 px-5 py-4 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus:ring-1 focus:ring-accent/60"
            />
            <button type="submit" disabled={loading} className={`${btnSolid} ${btnSizes.lg}`}>
              {loading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-accent-foreground/40 border-t-accent-foreground" />
              )}
              {loading ? "Checking" : "Check"}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Try a demo batch:</span>
            {DEMO_BATCHES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => tryDemo(b.id)}
                disabled={loading}
                className="rounded-full border border-border px-3 py-1.5 font-mono text-foreground transition-colors hover:border-accent/60 hover:text-accent"
              >
                {b.id} <span className="font-sans text-muted-foreground">({b.note})</span>
              </button>
            ))}
          </div>

          {loading && (
            <div className="mt-8 animate-pulse rounded-3xl border border-border bg-surface/60 p-8">
              <div className="h-4 w-40 rounded bg-surface-2" />
              <div className="mt-4 h-8 w-64 rounded bg-surface-2" />
              <div className="mt-6 h-20 rounded bg-surface-2" />
            </div>
          )}

          {result && !loading && <ResultCard result={result} />}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function ResultCard({ result }: { result: VerifyResult }) {
  if (result.status === "not-found") {
    return (
      <Shell tone="destructive" icon="✕" title="Not in the demo record" subtitle={result.batchId}>
        <p className="text-sm text-muted-foreground">
          This batch ID isn't in the demo record. That doesn't say anything about a real pack: this
          check only covers batches from the original demo.
        </p>
      </Shell>
    );
  }

  const { record } = result;
  const genuine = result.status === "genuine";

  return (
    <Shell
      tone={genuine ? "success" : "warning"}
      icon={genuine ? "✓" : "!"}
      title={genuine ? "Found in the demo record" : "Found, but expired"}
      subtitle={record.batchId}
    >
      <dl className="grid gap-4 sm:grid-cols-2">
        <Field label="Drug name" value={record.drugName} />
        <Field label="Manufacturer" value={record.manufacturer} />
        <Field label="Manufactured" value={record.manufactureDate} />
        <Field label="Expires" value={record.expiryDate} />
        <Field label="Transaction" value={record.txSignature} />
      </dl>
      {!genuine && (
        <p className="mt-6 text-sm text-warning">
          This batch is past its expiry date. Expired medicine shouldn't be sold.
        </p>
      )}
    </Shell>
  );
}

const TONES = {
  success: "border-accent/40 text-accent",
  warning: "border-warning/40 text-warning",
  destructive: "border-destructive/40 text-destructive",
} as const;

function Shell({
  tone,
  icon,
  title,
  subtitle,
  children,
}: {
  tone: keyof typeof TONES;
  icon: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`mt-8 animate-[rise_0.5s_ease-out_both] rounded-3xl border bg-surface/60 p-8 ${TONES[tone]}`}
    >
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-current text-base">
          {icon}
        </span>
        <div>
          <p className="text-lg font-semibold">{title}</p>
          <p className="font-display text-2xl font-bold text-foreground">{subtitle}</p>
        </div>
      </div>
      <div className="mt-7">{children}</div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs tracking-wide text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-1 text-sm font-medium break-all text-foreground">{value}</dd>
    </div>
  );
}
