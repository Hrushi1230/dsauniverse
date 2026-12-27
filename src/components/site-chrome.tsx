import { Link } from "@tanstack/react-router";
import {
  SITE_NAV,
  SITE_FOOTER_COLS,
  getFooterLinkTarget,
  type SiteNavKey as NavKey,
} from "@/content/nav";

export function AlgoraGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <line x1="8" y1="22" x2="24" y2="10" stroke="var(--primary)" strokeWidth="1.75" />
      <circle cx="8" cy="22" r="4" fill="var(--card)" stroke="var(--primary)" strokeWidth="1.75" />
      <circle
        cx="24"
        cy="10"
        r="4"
        fill="var(--primary)"
        stroke="var(--primary)"
        strokeWidth="1.75"
      />
    </svg>
  );
}

export function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <AlgoraGlyph />
      <span className="font-mono text-[22px] font-medium tracking-tight text-foreground">
        algora
      </span>
    </Link>
  );
}

export function SiteNav({ active }: { active?: NavKey }) {
  const links = SITE_NAV;

  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-y-1 px-4 py-2 md:h-[72px] md:flex-nowrap md:px-8 md:py-0">
        <Wordmark />
        <nav
          aria-label="Main"
          className="order-last flex w-full items-center justify-between font-sans text-[14px] text-foreground md:order-none md:w-auto md:justify-start md:gap-1 md:text-[15px]"
        >
          {links.map((l, i) => {
            const isActive = active === l.label;
            return (
              <div key={`${l.label}-${i}`} className="flex items-center">
                <Link
                  to={l.to}
                  className={`relative px-1.5 py-2.5 md:px-3 md:py-2 transition-colors ${
                    isActive ? "text-primary" : "hover:text-primary"
                  }`}
                >
                  {l.label}
                  {isActive && (
                    <span className="absolute inset-x-1.5 md:inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-primary" />
                  )}
                </Link>
                {i < links.length - 1 && (
                  <span className="hidden select-none text-xs text-primary md:inline">•</span>
                )}
              </div>
            );
          })}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            to="/dashboard"
            className="whitespace-nowrap rounded-full border border-hairline bg-card px-3 py-2 text-sm md:px-4 font-medium text-foreground hover:bg-secondary transition-colors"
          >
            My dashboard
          </Link>
          <Link
            to="/auth"
            className="whitespace-nowrap rounded-full bg-primary px-3 py-2 text-sm md:px-4 font-medium text-primary-foreground hover:bg-primary-glow transition-colors"
          >
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const cols = SITE_FOOTER_COLS;
  return (
    <footer className="mt-10 border-t border-hairline">
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-8 px-6 md:grid-cols-[1fr_2.5fr] md:px-8 py-14">
        <div>
          <Wordmark />
          <div className="mt-3 font-sans text-sm text-muted-foreground">
            See the algorithm think.
          </div>
          <div className="mt-2 font-mono text-[12px] text-muted-foreground">© 2026 Algora</div>
        </div>
        <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          {cols.map((c) => (
            <div key={c.h}>
              <div className="mb-3 font-mono text-[11px] tracking-wider text-primary">{c.h}</div>
              <ul className="space-y-2">
                {c.links.map((l) => (
                  <li key={l}>
                    <Link
                      to={getFooterLinkTarget(l)}
                      className="font-sans text-sm text-foreground/80 hover:text-primary transition-colors"
                    >
                      {l}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
