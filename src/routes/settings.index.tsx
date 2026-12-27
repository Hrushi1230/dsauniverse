import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, RotateCcw, Waves } from "lucide-react";
import { toast } from "sonner";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";
import { SettingsNav } from "@/components/settings-nav";
import useHydrated from "@/hooks/useHydrated";
import { buildDataExport } from "@/lib/data-export";
import { learnerName } from "@/lib/learner-name";
import { usePrefsStore } from "@/stores/prefsStore";
import { dayKey, useProgressStore } from "@/stores/progressStore";

export const Route = createFileRoute("/settings/")({
  component: Settings,
  head: () => ({
    meta: [
      { title: "Settings — Algora" },
      {
        name: "description",
        content: "Change your name, reduce motion, and download or reset your Algora progress.",
      },
      { property: "og:title", content: "Settings — Algora" },
      {
        property: "og:description",
        content: "Change your name, reduce motion, and download or reset your Algora progress.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const rowClass =
  "flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-hairline px-4 py-3.5 last:border-0";
const quietButton =
  "inline-flex h-11 shrink-0 items-center justify-center rounded-xl border border-hairline bg-card px-5 font-sans text-[14px] text-foreground hover:bg-secondary";

function RowText({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="min-w-[180px] flex-1">
      <div className="text-[14px] text-foreground">{title}</div>
      <p className="mt-0.5 font-mono text-[12px] leading-[1.5] text-muted-foreground">{detail}</p>
    </div>
  );
}

function Settings() {
  const hydrated = useHydrated();
  const savedName = usePrefsStore((s) => s.profile.fullName);
  const updateProfile = usePrefsStore((s) => s.updateProfile);
  const reducedMotion = usePrefsStore((s) => s.reducedMotion);
  const setReducedMotion = usePrefsStore((s) => s.setReducedMotion);
  const resetAll = useProgressStore((s) => s.resetAll);

  const [draftName, setDraftName] = useState("");
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    if (hydrated) setDraftName(savedName);
  }, [hydrated, savedName]);

  const isDirty = hydrated && draftName.trim() !== savedName;
  const motionReduced = hydrated && reducedMotion;

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ fullName: draftName.trim() });
    toast.success("Name saved in this browser");
  };

  const download = () => {
    const data = buildDataExport(
      localStorage.getItem("algora-progress"),
      localStorage.getItem("algora-prefs"),
      new Date().toISOString(),
    );
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `algora-data-${dayKey()}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const reset = () => {
    resetAll();
    setConfirmingReset(false);
    toast.success("Progress reset to zero");
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <AppSidebar active="Settings" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={["Settings"]} search />

        <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-5 sm:px-8 md:flex-row">
          <SettingsNav active="Profile" />

          <section className="min-w-0 flex-1 self-start rounded-2xl border border-hairline bg-card px-5 py-5 sm:px-7">
            <h1 className="text-[24px] font-semibold leading-none tracking-tight text-foreground">
              Settings
            </h1>
            <p className="mt-2 font-mono text-[12.5px] leading-[1.6] text-muted-foreground">
              Algora has no accounts. Everything here is saved in this browser only.
            </p>

            <form
              onSubmit={saveName}
              className="mt-5 flex flex-wrap items-end gap-4 border-b border-hairline pb-5"
            >
              <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-primary-tint font-mono text-[17px] text-primary">
                {learnerName(hydrated ? savedName : "").initials}
              </span>
              <label className="block min-w-[180px] flex-1">
                <span className="font-mono text-[12px] text-muted-foreground">Name (optional)</span>
                <input
                  className="mt-1.5 flex h-11 w-full items-center rounded-xl border border-hairline bg-card px-3.5 font-mono text-[13.5px] text-foreground outline-none focus:border-primary focus:ring-4 focus:ring-primary-tint"
                  value={draftName}
                  maxLength={60}
                  autoComplete="given-name"
                  onChange={(e) => setDraftName(e.target.value)}
                />
              </label>
              <button
                type="submit"
                disabled={!isDirty}
                className="h-11 rounded-xl bg-primary px-6 font-sans text-[14px] font-medium text-primary-foreground hover:bg-primary-glow disabled:opacity-45"
              >
                Save name
              </button>
            </form>

            <h2 className="mt-5 text-[19px] font-semibold leading-none tracking-tight text-foreground">
              Preferences
            </h2>
            <div className="mt-3 rounded-xl border border-hairline">
              <div className={rowClass}>
                <Waves className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <RowText
                  title="Reduce motion"
                  detail="Animations jump between steps instead of moving, and autoplay is off."
                />
                <button
                  type="button"
                  role="switch"
                  aria-checked={motionReduced}
                  aria-label="Reduce motion"
                  onClick={() => setReducedMotion(!reducedMotion)}
                  className="flex h-11 w-11 shrink-0 items-center"
                >
                  <span
                    className={`flex h-6 w-11 items-center rounded-full px-0.5 ${
                      motionReduced ? "bg-primary" : "bg-slate-soft"
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-card ${motionReduced ? "ml-auto" : ""}`}
                    />
                  </span>
                </button>
              </div>
            </div>

            <h2 className="mt-6 text-[19px] font-semibold leading-none tracking-tight text-foreground">
              Your data
            </h2>
            <div className="mt-3 rounded-xl border border-hairline">
              <div className={rowClass}>
                <Download className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <RowText
                  title="Download your data"
                  detail="Everything Algora has saved, as a JSON file."
                />
                <button type="button" onClick={download} className={quietButton}>
                  Download
                </button>
              </div>
              <div className={rowClass}>
                <RotateCcw className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <RowText
                  title={confirmingReset ? "Reset everything to zero?" : "Reset progress"}
                  detail={
                    confirmingReset
                      ? "XP, streak, solved questions and saved code will be deleted. This cannot be undone."
                      : "Start again from zero. Your name and preferences stay."
                  }
                />
                {confirmingReset ? (
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(false)}
                      className={quietButton}
                    >
                      Keep it
                    </button>
                    <button
                      type="button"
                      onClick={reset}
                      className="h-11 rounded-xl border border-error bg-card px-5 font-sans text-[14px] font-medium text-error hover:bg-secondary"
                    >
                      Reset progress
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(true)}
                    className={quietButton}
                  >
                    Reset…
                  </button>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
