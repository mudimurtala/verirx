import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { cardClass, errorClass, hintClass, inputClass, labelClass } from "@/components/form-styles";
import { btnSizes, btnSolid } from "@/lib/button-styles";
import { authErrorMessage, sendSignInLink } from "@/lib/auth";

const TITLE = "Shop sign in | VeriRx";

export const Route = createFileRoute("/signin")({
  head: () => ({
    meta: [
      { title: TITLE },
      {
        name: "description",
        content: "Sign in to your VeriRx shop with a link sent to your email.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SignInPage,
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SignInPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(value)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setState("sending");
    try {
      await sendSignInLink(value);
      setState("sent");
    } catch (err) {
      setError(authErrorMessage(err));
      setState("idle");
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-bold sm:text-4xl">Shop sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          For pharmacies and drug stores. We email you a sign-in link, so there's no password to
          remember.
        </p>

        <div className={`mt-8 ${cardClass}`}>
          {state === "sent" ? (
            <div role="status">
              <p className="text-base font-semibold">Check your email</p>
              <p className="mt-2 text-sm text-muted-foreground">
                We sent a sign-in link to{" "}
                <span className="break-all text-foreground">{email.trim()}</span>. Open it on this
                phone or computer. If you can't find it, check your spam folder.
              </p>
              <button
                type="button"
                onClick={() => setState("idle")}
                className="mt-4 text-sm text-accent underline-offset-4 hover:underline"
              >
                Use a different email
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate>
              <label htmlFor="email" className={labelClass}>
                Email address
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`mt-2 ${inputClass}`}
                aria-invalid={error !== null}
                aria-describedby={error ? "email-error" : "email-hint"}
              />
              {error ? (
                <p id="email-error" className={errorClass}>
                  {error}
                </p>
              ) : (
                <p id="email-hint" className={hintClass}>
                  Soon you'll also be able to sign in with a code on WhatsApp.
                </p>
              )}
              <button
                type="submit"
                disabled={state === "sending"}
                className={`mt-5 w-full ${btnSolid} ${btnSizes.md}`}
              >
                {state === "sending" ? "Sending link" : "Email me a sign-in link"}
              </button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Just checking a medicine? You don't need an account.{" "}
          <Link to="/verify" className="text-accent underline-offset-4 hover:underline">
            Check a batch
          </Link>
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
