import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Award } from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";
import { achievements } from "@/content/achievements";
import useHydrated from "@/hooks/useHydrated";
import { baselineProgress, useProgressStore } from "@/stores/progressStore";

export const Route = createFileRoute("/notifications")({
  component: Notifications,
  head: () => ({
    meta: [
      { title: "Notifications — Algora" },
      { name: "description", content: "The badges you have earned on Algora, newest first." },
      { property: "og:title", content: "Notifications — Algora" },
      {
        property: "og:description",
        content: "The badges you have earned on Algora, newest first.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const formatDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

function Notifications() {
  const hydrated = useHydrated();
  const live = useProgressStore((s) => s.achievements);
  const unlocked = hydrated ? live : baselineProgress.achievements;

  const items = useMemo(
    () =>
      achievements
        .flatMap((a) => {
          const at = unlocked[a.id]?.unlockedAt;
          return at ? [{ ...a, at }] : [];
        })
        .sort((a, b) => b.at.localeCompare(a.at)),
    [unlocked],
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <AppSidebar active="Notifications" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={["Notifications"]} search />

        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-8">
          <section className="overflow-hidden rounded-2xl border border-hairline bg-card">
            <div className="border-b border-hairline px-5 py-5">
              <h1 className="text-[24px] font-semibold leading-none tracking-tight text-foreground">
                Notifications
              </h1>
              <p className="mt-2 font-mono text-[12.5px] leading-[1.6] text-muted-foreground">
                Badges you earn appear here. Algora does not send emails or push messages.
              </p>
            </div>

            {items.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="text-[15px] text-foreground">Nothing here yet</p>
                <Link
                  to="/achievements"
                  className="mt-2 inline-flex min-h-11 items-center font-mono text-[13px] text-primary hover:underline"
                >
                  See the badges you can earn
                </Link>
              </div>
            ) : (
              <ul>
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-3 border-b border-hairline px-5 py-3 last:border-0"
                  >
                    <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-hairline bg-primary-tint/70">
                      <Award className="h-[19px] w-[19px] text-primary" strokeWidth={1.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14.5px] font-medium text-foreground">
                        You earned the {item.name} badge
                      </div>
                      <p className="mt-0.5 font-mono text-[12.5px] text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[12.5px] text-muted-foreground">
                      {formatDate(item.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
