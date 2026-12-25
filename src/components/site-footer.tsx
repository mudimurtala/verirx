import { Link } from "@tanstack/react-router";
import { Github, Mail, Phone } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

const REPO = "https://github.com/mudimurtala/verirx";

const iconLink =
  "flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-accent/60 hover:text-accent";
const heading = "text-xs font-semibold tracking-wider text-muted-foreground uppercase";
const linkClass = "text-sm text-foreground/80 transition-colors hover:text-accent";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-surface/40">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr] md:py-14">
        <div className="min-w-0">
          <BrandLogo size="lg" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Making sure NAFDAC drug recalls reach the shelf, with a public record on Solana.
          </p>
          <div className="mt-5 flex gap-2">
            <a
              href="mailto:ibnmuhyideen95@gmail.com"
              aria-label="Email ibnmuhyideen95@gmail.com"
              title="ibnmuhyideen95@gmail.com"
              className={iconLink}
            >
              <Mail className="h-4 w-4" />
            </a>
            <a
              href="tel:+2348140943947"
              aria-label="Call +234 814 094 3947"
              title="+234 814 094 3947"
              className={iconLink}
            >
              <Phone className="h-4 w-4" />
            </a>
            <a
              href={REPO}
              target="_blank"
              rel="noreferrer"
              aria-label="VeriRx source code on GitHub"
              title="Source code on GitHub"
              className={iconLink}
            >
              <Github className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6 md:contents">
          <div className="min-w-0">
            <p className={heading}>Product</p>
            <ul className="mt-4 space-y-3">
              <li>
                <Link to="/shop" className={linkClass}>
                  For shops
                </Link>
              </li>
              <li>
                <Link to="/verify" className={linkClass}>
                  Check a batch
                </Link>
              </li>
              <li>
                <Link to="/register" className={linkClass}>
                  Original grant demo
                </Link>
              </li>
            </ul>
          </div>
          <div className="min-w-0">
            <p className={heading}>Project</p>
            <ul className="mt-4 space-y-3">
              <li>
                <a href={`${REPO}#readme`} target="_blank" rel="noreferrer" className={linkClass}>
                  How it works
                </a>
              </li>
              <li>
                <a href={REPO} target="_blank" rel="noreferrer" className={linkClass}>
                  Source code
                </a>
              </li>
              <li>
                <a
                  href="https://explorer.solana.com/address/MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr?cluster=devnet"
                  target="_blank"
                  rel="noreferrer"
                  className={linkClass}
                >
                  Memo program
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>© {new Date().getFullYear()} VeriRx · Built in Ilorin, Nigeria</span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warning" />
            Running on Solana devnet, not yet on mainnet
          </span>
        </div>
      </div>
    </footer>
  );
}
