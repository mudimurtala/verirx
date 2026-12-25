import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import type { User } from "firebase/auth";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { cardClass, errorClass, hintClass, inputClass, labelClass } from "@/components/form-styles";
import { btnGhost, btnSizes, btnSolid } from "@/lib/button-styles";
import { signOutUser, useAuthUser } from "@/lib/auth";
import { createShop, getMyShop, type Shop } from "@/lib/shops";
import { listRecentStock, type StockRecord } from "@/lib/stock";
import { formatDate } from "@/lib/format";
import {
  NIGERIAN_STATES,
  SHOP_TYPE_LABELS,
  SHOP_TYPES,
  isExpired,
  shopInputSchema,
  type ShopInput,
} from "@/core";

export const Route = createFileRoute("/shop")({
  head: () => ({ meta: [{ title: "Your shop | VeriRx" }, { name: "robots", content: "noindex" }] }),
  component: ShopPage,
});

function ShopPage() {
  const auth = useAuthUser();

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-16">
        {auth.status === "loading" && <p className="text-sm text-muted-foreground">Loading...</p>}

        {auth.status === "signed-out" && (
          <div className={cardClass}>
            <h1 className="text-2xl font-bold">Sign in to your shop</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              VeriRx alerts your pharmacy or drug store when NAFDAC recalls a batch you hold.
            </p>
            <Link to="/signin" className={`mt-5 w-full sm:w-auto ${btnSolid} ${btnSizes.md}`}>
              Sign in
            </Link>
          </div>
        )}

        {auth.status === "signed-in" && <SignedIn user={auth.user} />}
      </main>
      <SiteFooter />
    </div>
  );
}

function SignedIn({ user }: { user: User }) {
  const [shop, setShop] = useState<Shop | null | undefined>(undefined);
  const [loadError, setLoadError] = useState(false);

  const load = () => {
    setLoadError(false);
    getMyShop(user.uid)
      .then(setShop)
      .catch(() => setLoadError(true));
  };

  useEffect(load, [user.uid]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 break-all text-xs text-muted-foreground">Signed in as {user.email}</p>
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="text-xs text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
        >
          Sign out
        </button>
      </div>

      {loadError && (
        <div className={`mt-6 ${cardClass}`}>
          <p className={errorClass}>We couldn't load your shop. Check your connection.</p>
          <button type="button" onClick={load} className={`mt-4 ${btnGhost} ${btnSizes.sm}`}>
            Try again
          </button>
        </div>
      )}

      {!loadError && shop === undefined && (
        <p className="mt-6 text-sm text-muted-foreground">Loading your shop...</p>
      )}
      {!loadError && shop === null && <CreateShopForm uid={user.uid} onCreated={load} />}
      {!loadError && shop && <ShopSummary shop={shop} />}
    </>
  );
}

const STATUS_TEXT: Record<Shop["verification"]["status"], string> = {
  unverified: "Not verified yet",
  pending: "Verification in progress",
  verified: "Verified",
  revoked: "Verification revoked",
};

function ShopSummary({ shop }: { shop: Shop }) {
  return (
    <div className="mt-6 space-y-6">
      <div className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="min-w-0 break-words text-2xl font-bold">{shop.name}</h1>
          <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            {STATUS_TEXT[shop.verification.status]}
          </span>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <Row label="Type" value={SHOP_TYPE_LABELS[shop.type]} />
          <Row label="Address" value={`${shop.address}, ${shop.lga}, ${shop.state}`} />
          <Row label="WhatsApp" value={shop.whatsapp} />
          {shop.licenceNo && <Row label="Licence no." value={shop.licenceNo} />}
        </dl>
        {shop.verification.status === "unverified" && (
          <p className={`mt-4 ${hintClass}`}>
            You'll still get recall alerts. We verify your licence before your shop gets a public
            page.
          </p>
        )}
      </div>

      <StockCard shopId={shop.id} />
    </div>
  );
}

function StockCard({ shopId }: { shopId: string }) {
  const [items, setItems] = useState<StockRecord[] | undefined>(undefined);
  const [loadError, setLoadError] = useState(false);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    listRecentStock(shopId)
      .then(setItems)
      .catch(() => setLoadError(true));
  }, [shopId]);

  return (
    <div className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Your stock</h2>
        <Link to="/shop/receive" className={`w-full sm:w-auto ${btnSolid} ${btnSizes.sm}`}>
          Receive stock
        </Link>
      </div>

      {loadError && (
        <p className={`mt-4 ${errorClass}`}>We couldn't load your stock. Refresh to try again.</p>
      )}
      {!loadError && items === undefined && (
        <p className="mt-4 text-sm text-muted-foreground">Loading...</p>
      )}
      {items?.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Nothing recorded yet. Record each batch as it arrives, and we'll tell you the moment
          NAFDAC recalls one you hold.
        </p>
      )}
      {items && items.length > 0 && (
        <ul className="mt-4 divide-y divide-border">
          {items.map((item) => {
            const expired = item.expDate !== "" && isExpired(item.expDate, today);
            return (
              <li key={item.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 break-words text-sm font-medium">{item.productName}</p>
                  <span className="shrink-0 text-xs text-muted-foreground">x{item.qty}</span>
                </div>
                <p className="mt-1 break-words text-xs text-muted-foreground">
                  Batch {item.batch}
                  {item.expDate && (
                    <>
                      {" "}
                      · Exp{" "}
                      <span className={expired ? "text-destructive" : undefined}>
                        {formatDate(item.expDate)}
                        {expired && " (expired)"}
                      </span>
                    </>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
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

const EMPTY: ShopInput = {
  name: "",
  type: "pharmacy",
  licenceNo: "",
  address: "",
  lga: "",
  state: "Kwara",
  whatsapp: "",
  language: "en",
};

type Field = keyof ShopInput;

function CreateShopForm({ uid, onCreated }: { uid: string; onCreated: () => void }) {
  const [values, setValues] = useState<ShopInput>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const set = (field: Field) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = shopInputSchema.safeParse(values);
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
    setSaving(true);
    setSaveError(null);
    try {
      await createShop(uid, parsed.data);
      onCreated();
    } catch {
      setSaveError("We couldn't save your shop. Check your connection and try again.");
      setSaving(false);
    }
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
    <form onSubmit={onSubmit} noValidate className={`mt-6 ${cardClass}`}>
      <h1 className="text-2xl font-bold">Set up your shop</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This takes a minute. We use it to send recall alerts to the right place.
      </p>

      <div className="mt-6 space-y-5">
        <div>
          <label htmlFor="name" className={labelClass}>
            Shop name
          </label>
          <input
            id="name"
            value={values.name}
            onChange={set("name")}
            autoComplete="organization"
            className={`mt-2 ${inputClass}`}
            {...aria("name")}
          />
          {fieldError("name")}
        </div>

        <div>
          <label htmlFor="type" className={labelClass}>
            Type of shop
          </label>
          <select
            id="type"
            value={values.type}
            onChange={set("type")}
            className={`mt-2 ${inputClass}`}
            {...aria("type")}
          >
            {SHOP_TYPES.map((t) => (
              <option key={t} value={t}>
                {SHOP_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          {fieldError("type")}
        </div>

        <div>
          <label htmlFor="licenceNo" className={labelClass}>
            Premises licence number <span className="text-muted-foreground">(optional)</span>
          </label>
          <input
            id="licenceNo"
            value={values.licenceNo}
            onChange={set("licenceNo")}
            className={`mt-2 ${inputClass}`}
            {...aria("licenceNo")}
          />
          {fieldError("licenceNo") ?? (
            <p className={hintClass}>
              From your PCN or PPMV licence. Needed later to verify your shop.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="address" className={labelClass}>
            Street address
          </label>
          <input
            id="address"
            value={values.address}
            onChange={set("address")}
            autoComplete="street-address"
            className={`mt-2 ${inputClass}`}
            {...aria("address")}
          />
          {fieldError("address")}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="lga" className={labelClass}>
              Local government area
            </label>
            <input
              id="lga"
              value={values.lga}
              onChange={set("lga")}
              className={`mt-2 ${inputClass}`}
              {...aria("lga")}
            />
            {fieldError("lga")}
          </div>
          <div>
            <label htmlFor="state" className={labelClass}>
              State
            </label>
            <select
              id="state"
              value={values.state}
              onChange={set("state")}
              className={`mt-2 ${inputClass}`}
              {...aria("state")}
            >
              {NIGERIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {fieldError("state")}
          </div>
        </div>

        <div>
          <label htmlFor="whatsapp" className={labelClass}>
            WhatsApp number for alerts
          </label>
          <input
            id="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0803 123 4567"
            value={values.whatsapp}
            onChange={set("whatsapp")}
            className={`mt-2 ${inputClass}`}
            {...aria("whatsapp")}
          />
          {fieldError("whatsapp") ?? <p className={hintClass}>Recall alerts arrive here.</p>}
        </div>
      </div>

      {saveError && <p className={`mt-5 ${errorClass}`}>{saveError}</p>}

      <button type="submit" disabled={saving} className={`mt-6 w-full ${btnSolid} ${btnSizes.md}`}>
        {saving ? "Saving" : "Save my shop"}
      </button>
      <p className={`mt-3 text-center ${hintClass}`}>
        Only you can see these details. We never put them on the blockchain.
      </p>
    </form>
  );
}
