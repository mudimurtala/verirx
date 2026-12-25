import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { User } from "firebase/auth";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { cardClass, errorClass, hintClass, inputClass, labelClass } from "@/components/form-styles";
import { btnGhost, btnSizes, btnSolid } from "@/lib/button-styles";
import { useAuthUser } from "@/lib/auth";
import { getMyShop, type Shop } from "@/lib/shops";
import { addStock } from "@/lib/stock";
import { formatDate } from "@/lib/format";
import { CodeScanner } from "@/components/code-scanner";
import {
  EMPTY_STOCK_FORM,
  STOCK_WARNING_TEXT,
  interpretCode,
  stockFormFromCode,
  stockInputSchema,
  stockWarnings,
  type ScannedCode,
  type StockDetails,
  type StockFormValues,
} from "@/core";

export const Route = createFileRoute("/shop_/receive")({
  head: () => ({
    meta: [{ title: "Receive stock | VeriRx" }, { name: "robots", content: "noindex" }],
  }),
  component: ReceivePage,
});

function ReceivePage() {
  const auth = useAuthUser();

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
        <Link
          to="/shop"
          className="inline-flex items-center gap-1 py-2 text-sm text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
        >
          <span aria-hidden="true">&larr;</span> Back to your shop
        </Link>

        {auth.status === "loading" && (
          <p className="mt-6 text-sm text-muted-foreground">Loading...</p>
        )}

        {auth.status === "signed-out" && (
          <div className={`mt-6 ${cardClass}`}>
            <h1 className="text-2xl font-bold">Sign in first</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Sign in to record the stock your shop receives.
            </p>
            <Link to="/signin" className={`mt-5 w-full sm:w-auto ${btnSolid} ${btnSizes.md}`}>
              Sign in
            </Link>
          </div>
        )}

        {auth.status === "signed-in" && <WithShop user={auth.user} />}
      </main>
      <SiteFooter />
    </div>
  );
}

function WithShop({ user }: { user: User }) {
  const [shop, setShop] = useState<Shop | null | undefined>(undefined);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    getMyShop(user.uid)
      .then(setShop)
      .catch(() => setLoadError(true));
  }, [user.uid]);

  if (loadError) {
    return (
      <p className={`mt-6 ${errorClass}`}>
        We couldn't load your shop. Check your connection and refresh.
      </p>
    );
  }
  if (shop === undefined) {
    return <p className="mt-6 text-sm text-muted-foreground">Loading your shop...</p>;
  }
  if (shop === null) {
    return (
      <div className={`mt-6 ${cardClass}`}>
        <h1 className="text-2xl font-bold">Set up your shop first</h1>
        <Link to="/shop" className={`mt-5 w-full sm:w-auto ${btnSolid} ${btnSizes.md}`}>
          Set up my shop
        </Link>
      </div>
    );
  }
  return <ReceiveFlow shop={shop} uid={user.uid} />;
}

type Field = keyof StockFormValues;
type Step = "form" | "confirm" | "saved";

function ReceiveFlow({ shop, uid }: { shop: Shop; uid: string }) {
  const [values, setValues] = useState<StockFormValues>(EMPTY_STOCK_FORM);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [step, setStep] = useState<Step>("form");
  const [checked, setChecked] = useState<StockDetails | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [scanText, setScanText] = useState("");
  const [scanMessage, setScanMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  const set = (field: Field) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  const batchRef = useRef<HTMLInputElement>(null);

  /** Fills the form from any code, from the camera, a photo or a USB scanner. */
  const applyCode = (code: ScannedCode) => {
    const next = stockFormFromCode(values, code);
    if (next === null) {
      setScanMessage({
        ok: false,
        text: "This code doesn't carry details we can use. Type the details below.",
      });
      return;
    }
    setValues(next);
    setErrors({});
    if (code.kind === "gs1") {
      const parts = [
        code.data.batch && `batch ${code.data.batch}`,
        code.data.expiry && `expiry ${formatDate(code.data.expiry)}`,
      ].filter(Boolean);
      setScanMessage({
        ok: true,
        text: `Code read${parts.length ? `: ${parts.join(", ")}` : ""}. Check the details below.`,
      });
    } else if (code.kind === "gtin") {
      setScanMessage({
        ok: true,
        text: `Barcode read (${code.gtin}). It doesn't carry the batch or expiry, so type those from the pack.`,
      });
    }
    window.setTimeout(() => {
      if (next.productName.trim() === "") nameRef.current?.focus();
      else if (next.batch.trim() === "") batchRef.current?.focus();
    }, 0);
  };

  const applyScan = () => {
    const code = interpretCode(scanText);
    if (code.kind === "unknown") {
      setScanMessage({
        ok: false,
        text: "We couldn't use that code. Scan it again, or type the details below.",
      });
      return;
    }
    setScanText("");
    applyCode(code);
  };

  const onScanKey = (e: KeyboardEvent<HTMLInputElement>) => {
    // USB and Bluetooth scanners type the code and then press Enter.
    if (e.key === "Enter") {
      e.preventDefault();
      applyScan();
    }
  };

  const onCheck = (e: FormEvent) => {
    e.preventDefault();
    const parsed = stockInputSchema.safeParse(values);
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as Field | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setChecked(parsed.data);
    setSaveError(null);
    setStep("confirm");
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const onSave = async () => {
    if (!checked) return;
    setSaving(true);
    setSaveError(null);
    try {
      await addStock(shop.id, uid, checked);
      setStep("saved");
    } catch {
      setSaveError("We couldn't save this batch. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const receiveAnother = () => {
    setValues(EMPTY_STOCK_FORM);
    setChecked(null);
    setScanMessage(null);
    setStep("form");
  };

  const fieldError = (f: Field) =>
    errors[f] ? (
      <p id={`${f}-error`} className={errorClass}>
        {errors[f]}
      </p>
    ) : null;

  const aria = (f: Field) => ({
    "aria-invalid": errors[f] !== undefined,
    "aria-describedby": errors[f] ? `${f}-error` : undefined,
  });

  return (
    <div ref={topRef} className="mt-6 scroll-mt-24">
      {step === "saved" && checked && (
        <div className={cardClass} role="status">
          <h1 className="text-2xl font-bold">Saved</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {checked.qty} {checked.qty === 1 ? "pack" : "packs"} of {checked.productName}, batch{" "}
            {checked.batch}. We'll alert {shop.name} if NAFDAC recalls this batch.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={receiveAnother}
              className={`w-full sm:w-auto ${btnSolid} ${btnSizes.md}`}
            >
              Receive another
            </button>
            <Link to="/shop" className={`w-full sm:w-auto ${btnGhost} ${btnSizes.md}`}>
              Back to shop
            </Link>
          </div>
        </div>
      )}

      {step === "confirm" && checked && (
        <div className={cardClass}>
          <h1 className="text-2xl font-bold">Check and save</h1>
          <p className="mt-2 text-sm text-muted-foreground">Make sure this matches the pack.</p>
          <dl className="mt-5 space-y-2 text-sm">
            <Row label="Product" value={checked.productName} />
            <Row label="Batch" value={checked.batch} />
            <Row
              label="Expiry"
              value={checked.expDate ? formatDate(checked.expDate) : "Not given"}
            />
            {checked.mfgDate && <Row label="Made" value={formatDate(checked.mfgDate)} />}
            <Row label="NAFDAC no." value={checked.nafdacRegNo || "Not given"} />
            {checked.gtin && <Row label="Barcode" value={checked.gtin} />}
            {checked.serial && <Row label="Serial" value={checked.serial} />}
            <Row
              label="Quantity"
              value={`${checked.qty} ${checked.qty === 1 ? "pack" : "packs"}`}
            />
          </dl>

          {stockWarnings(checked).map((w) => (
            <p
              key={w}
              className={`mt-4 rounded-xl border px-4 py-3 text-xs ${
                w === "expired"
                  ? "border-destructive/50 text-destructive"
                  : "border-border text-muted-foreground"
              }`}
            >
              {STOCK_WARNING_TEXT[w]}
            </p>
          ))}

          {saveError && <p className={`mt-4 ${errorClass}`}>{saveError}</p>}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => void onSave()}
              disabled={saving}
              className={`w-full sm:w-auto ${btnSolid} ${btnSizes.md}`}
            >
              {saving ? "Saving" : "Save batch"}
            </button>
            <button
              type="button"
              onClick={() => setStep("form")}
              disabled={saving}
              className={`w-full sm:w-auto ${btnGhost} ${btnSizes.md}`}
            >
              Edit
            </button>
          </div>
        </div>
      )}

      {step === "form" && (
        <form onSubmit={onCheck} noValidate className={cardClass}>
          <h1 className="text-2xl font-bold">Receive stock</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Record each batch as it arrives. One entry per product and batch.
          </p>

          <div className="mt-6 rounded-2xl border border-border p-4">
            <p className={labelClass}>Scan a code on the pack</p>
            <p className={hintClass}>
              Square code (DataMatrix), barcode or QR code. No code on the pack? Type the details
              below.
            </p>

            <CodeScanner onCode={applyCode} />

            <label htmlFor="scan" className={`mt-4 block ${hintClass}`}>
              Using a USB or Bluetooth scanner? Click here, then scan.
            </label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input
                id="scan"
                value={scanText}
                onChange={(e) => setScanText(e.target.value)}
                onKeyDown={onScanKey}
                autoComplete="off"
                spellCheck={false}
                placeholder="Scanner input"
                className={`min-w-0 flex-1 ${inputClass}`}
              />
              <button
                type="button"
                onClick={applyScan}
                disabled={scanText.trim() === ""}
                className={`w-full sm:w-auto ${btnGhost} ${btnSizes.sm}`}
              >
                Read code
              </button>
            </div>

            {scanMessage && (
              <p
                role="status"
                className={scanMessage.ok ? "mt-3 text-xs text-accent" : `mt-3 ${errorClass}`}
              >
                {scanMessage.text}
              </p>
            )}
          </div>

          <div className="mt-6 space-y-5">
            <div>
              <label htmlFor="productName" className={labelClass}>
                Product name
              </label>
              <input
                id="productName"
                ref={nameRef}
                value={values.productName}
                onChange={set("productName")}
                placeholder="e.g. Augmentin 625mg tablets"
                className={`mt-2 ${inputClass}`}
                {...aria("productName")}
              />
              {fieldError("productName")}
            </div>

            <div>
              <label htmlFor="batch" className={labelClass}>
                Batch number
              </label>
              <input
                id="batch"
                ref={batchRef}
                value={values.batch}
                onChange={set("batch")}
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="Printed as B.No. or Lot"
                className={`mt-2 ${inputClass}`}
                {...aria("batch")}
              />
              {fieldError("batch")}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="expDate" className={labelClass}>
                  Expiry date
                </label>
                <input
                  id="expDate"
                  value={values.expDate}
                  onChange={set("expDate")}
                  inputMode="numeric"
                  placeholder="03/2029"
                  className={`mt-2 ${inputClass}`}
                  {...aria("expDate")}
                />
                {fieldError("expDate")}
              </div>
              <div>
                <label htmlFor="mfgDate" className={labelClass}>
                  Manufacture date <span className="text-muted-foreground">(optional)</span>
                </label>
                <input
                  id="mfgDate"
                  value={values.mfgDate}
                  onChange={set("mfgDate")}
                  inputMode="numeric"
                  placeholder="03/2026"
                  className={`mt-2 ${inputClass}`}
                  {...aria("mfgDate")}
                />
                {fieldError("mfgDate")}
              </div>
            </div>

            <div>
              <label htmlFor="nafdacRegNo" className={labelClass}>
                NAFDAC number
              </label>
              <input
                id="nafdacRegNo"
                value={values.nafdacRegNo}
                onChange={set("nafdacRegNo")}
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="e.g. A4-4719"
                className={`mt-2 ${inputClass}`}
                {...aria("nafdacRegNo")}
              />
              {fieldError("nafdacRegNo") ?? (
                <p className={hintClass}>
                  Printed as NAFDAC Reg. No. It makes recall matches much more certain.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="qty" className={labelClass}>
                Quantity received (packs)
              </label>
              <input
                id="qty"
                value={values.qty}
                onChange={set("qty")}
                inputMode="numeric"
                className={`mt-2 ${inputClass}`}
                {...aria("qty")}
              />
              {fieldError("qty")}
            </div>

            <details className="group" open={values.gtin !== "" || errors.gtin !== undefined}>
              <summary className="cursor-pointer text-sm text-muted-foreground">
                Barcode number (optional)
              </summary>
              <input
                id="gtin"
                aria-label="Barcode number"
                value={values.gtin}
                onChange={set("gtin")}
                inputMode="numeric"
                placeholder="The digits under the barcode"
                className={`mt-2 ${inputClass}`}
                {...aria("gtin")}
              />
              {fieldError("gtin")}
            </details>
          </div>

          <button type="submit" className={`mt-6 w-full ${btnSolid} ${btnSizes.md}`}>
            Continue
          </button>
        </form>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{value}</dd>
    </div>
  );
}
