import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { AlgoraGlyph } from "@/components/site-chrome";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
  head: () => ({
    meta: [
      { title: "Set a new password — Algora" },
      {
        name: "description",
        content:
          "Choose a new Algora password. Make it strong — you'll be signed in automatically after resetting.",
      },
      { property: "og:title", content: "Set a new password — Algora" },
      {
        property: "og:description",
        content:
          "Choose a new Algora password. Make it strong — you'll be signed in automatically after resetting.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function ResetPasswordPage() {
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-paper text-foreground">
      <header className="shrink-0 border-b border-hairline bg-white">
        <div className="mx-auto flex h-[64px] max-w-[1280px] items-center justify-between px-8">
          <Link to="/" className="flex items-center gap-2">
            <AlgoraGlyph />
            <span className="font-mono text-[22px] font-medium tracking-tight text-foreground">
              algora
            </span>
          </Link>
          <span className="font-mono text-[13px] text-muted-foreground">
            arjun@stanford.edu
          </span>
        </div>
      </header>

      <main className="flex flex-1 min-h-0 items-center justify-center overflow-hidden px-6 py-6">
        <div className="w-full max-w-[560px] rounded-2xl border border-hairline bg-white px-10 py-8 shadow-sm">
          <div className="flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-tint">
              <ShieldCheck className="h-7 w-7 text-primary" strokeWidth={1.75} />
            </div>
          </div>

          <div className="mt-4 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary-tint px-3 py-1 font-mono text-[11px] tracking-wider text-primary">
              <span className="text-[10px]">◆</span> CHOOSE A NEW PASSWORD
            </div>
          </div>

          <h1 className="mt-3 text-center font-sans text-[32px] font-semibold leading-[1.1] tracking-[-0.02em] text-foreground">
            Set a new password
            <span className="ml-1.5 inline-block h-2.5 w-2.5 bg-primary" />
          </h1>

          <p className="mt-2.5 text-center font-mono text-[13px] text-muted-foreground">
            Make it strong — you won't need it often.
          </p>

          <form
            className="mt-6 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
            }}
          >
            <div className="space-y-1.5">
              <Label
                htmlFor="new-password"
                className="font-mono text-[11px] uppercase tracking-wider text-foreground"
              >
                New password
              </Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showNew ? "text" : "password"}
                  defaultValue="Algora2026"
                  className="h-12 rounded-xl border-hairline bg-white pr-11 font-mono text-[15px] tracking-[0.15em] focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showNew ? "Hide password" : "Show password"}
                >
                  {showNew ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <div className="flex flex-1 gap-2">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span
                      key={i}
                      className={`h-1.5 flex-1 rounded-full ${i < 4 ? "bg-primary" : "bg-hairline"}`}
                    />
                  ))}
                </div>
                <span className="font-mono text-[12px] text-primary">Strong</span>
              </div>

              <div className="flex flex-wrap items-center gap-x-8 gap-y-1.5 pt-1.5">
                {["8+ characters", "One number", "One uppercase letter"].map((r) => (
                  <span key={r} className="flex items-center gap-1.5 font-mono text-[12px] text-muted-foreground">
                    <Check className="h-3.5 w-3.5 text-primary" />
                    {r}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="confirm-password"
                className="font-mono text-[11px] uppercase tracking-wider text-foreground"
              >
                Confirm password
              </Label>
              <div className="relative">
                <Input
                  id="confirm-password"
                  type={showConfirm ? "text" : "password"}
                  defaultValue="Algora2026"
                  className="h-12 rounded-xl border-hairline bg-white pr-11 font-mono text-[15px] tracking-[0.15em] focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                </button>
              </div>
              <div className="flex justify-end pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary-tint px-3 py-1.5 font-mono text-[12px] text-primary">
                  <Check className="h-3.5 w-3.5" /> Passwords match
                </span>
              </div>
            </div>

            <button
              type="submit"
              className="h-12 w-full rounded-xl bg-primary font-mono text-[15px] font-medium text-primary-foreground transition-colors hover:bg-primary-glow"
            >
              Update password
            </button>
          </form>

          <p className="mt-3 text-center font-mono text-[12px] text-muted-foreground">
            You'll be signed in automatically after resetting.
          </p>
        </div>
      </main>

      <footer className="flex h-[44px] shrink-0 items-center justify-center border-t border-hairline bg-white">
        <div className="text-center font-mono text-[12px] text-muted-foreground">
          © 2026 Algora · Account security
        </div>
      </footer>
    </div>
  );
}
