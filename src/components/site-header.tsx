import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { btnOutline, btnSizes, btnSolid } from "@/lib/button-styles";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "For shops" },
  { to: "/verify", label: "Check a batch" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:h-20 md:px-6">
        <Link to="/" aria-label="VeriRx home" onClick={() => setOpen(false)}>
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.to === "/" }}
              activeProps={{ className: "text-foreground" }}
              className="transition-colors hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Wrapped so "hidden" isn't overridden by the button's own inline-flex on phones */}
        <div className="hidden md:block">
          <Link to="/shop" className={`${btnOutline} ${btnSizes.sm}`}>
            Set up my shop
          </Link>
        </div>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground md:hidden"
        >
          <span className="relative block h-3.5 w-4">
            <span
              className={`absolute left-0 h-0.5 w-4 bg-current transition-all ${open ? "top-1.5 rotate-45" : "top-0"}`}
            />
            <span
              className={`absolute left-0 top-1.5 h-0.5 w-4 bg-current transition-opacity ${open ? "opacity-0" : "opacity-100"}`}
            />
            <span
              className={`absolute left-0 h-0.5 w-4 bg-current transition-all ${open ? "top-1.5 -rotate-45" : "top-3"}`}
            />
          </span>
        </button>

        {open && (
          <nav
            aria-label="Main"
            className="absolute inset-x-0 top-full z-40 border-b border-border bg-background px-4 pt-3 pb-5 shadow-[0_24px_48px_rgba(0,0,0,0.65)] md:hidden"
          >
            <div className="flex flex-col">
              {navLinks.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  activeOptions={{ exact: l.to === "/" }}
                  activeProps={{ className: "text-foreground" }}
                  onClick={() => setOpen(false)}
                  className="group flex items-center justify-between border-b border-border/60 py-4 text-base text-muted-foreground transition-colors hover:text-foreground"
                >
                  {l.label}
                  <span
                    aria-hidden="true"
                    className="text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                  >
                    &rarr;
                  </span>
                </Link>
              ))}
            </div>
            <Link
              to="/shop"
              onClick={() => setOpen(false)}
              className={`mt-5 w-full ${btnSolid} ${btnSizes.md}`}
            >
              Set up my shop
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
