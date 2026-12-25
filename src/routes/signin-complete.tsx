import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { cardClass, errorClass, inputClass, labelClass } from "@/components/form-styles";
import { btnSizes, btnSolid } from "@/lib/button-styles";
import { authErrorMessage, completeSignIn, isEmailSignInLink, rememberedEmail } from "@/lib/auth";

export const Route = createFileRoute("/signin-complete")({
  head: () => ({
    meta: [{ title: "Signing in | VeriRx" }, { name: "robots", content: "noindex" }],
  }),
  component: SignInCompletePage,
});

type Phase = "checking" | "need-email" | "signing-in" | "bad-link" | "error";

function SignInCompletePage() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("checking");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const finish = async (address: string) => {
    setPhase("signing-in");
    try {
      await completeSignIn(address.trim().toLowerCase(), window.location.href);
      // Remove the one-time code from the address bar and history.
      window.history.replaceState(null, "", "/signin-complete");
      await navigate({ to: "/shop", replace: true });
    } catch (err) {
      setError(authErrorMessage(err));
      setPhase("error");
    }
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!isEmailSignInLink(window.location.href)) {
      setPhase("bad-link");
      return;
    }
    const saved = rememberedEmail();
    if (saved) void finish(saved);
    else setPhase("need-email");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (email.trim()) void finish(email);
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-10 sm:px-6 sm:py-16">
        <h1 className="text-3xl font-bold sm:text-4xl">Signing you in</h1>
        <div className={`mt-8 ${cardClass}`} role="status" aria-live="polite">
          {(phase === "checking" || phase === "signing-in") && (
            <p className="text-sm text-muted-foreground">One moment...</p>
          )}

          {phase === "need-email" && (
            <form onSubmit={onSubmit}>
              <p className="text-sm text-muted-foreground">
                You opened the link on a different phone or browser. Confirm your email to finish
                signing in.
              </p>
              <label htmlFor="email" className={`mt-4 ${labelClass}`}>
                Email address
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`mt-2 ${inputClass}`}
              />
              <button type="submit" className={`mt-5 w-full ${btnSolid} ${btnSizes.md}`}>
                Continue
              </button>
            </form>
          )}

          {(phase === "bad-link" || phase === "error") && (
            <div>
              <p className={errorClass}>
                {phase === "bad-link" ? "This isn't a valid sign-in link." : error}
              </p>
              <Link to="/signin" className={`mt-5 w-full ${btnSolid} ${btnSizes.md}`}>
                Get a new link
              </Link>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
