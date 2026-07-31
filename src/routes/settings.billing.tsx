import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Download } from "lucide-react";
import { AppSidebar, AppWorkspaceBar } from "@/components/app-shell";
import { SettingsNav } from "@/components/settings-nav";

export const Route = createFileRoute("/settings/billing")({
  component: Billing,
  head: () => ({
    meta: [
      { title: "Subscription & billing — Pro Annual — Algora" },
      {
        name: "description",
        content:
          "Manage your Algora plan and payment details: Pro Annual at $96/year, saved card, invoice history and usage this cycle.",
      },
      { property: "og:title", content: "Subscription & billing — Pro Annual — Algora" },
      {
        property: "og:description",
        content: "Change your plan, update payment details and download past invoices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const INVOICES = [
  { id: "INV-2041", date: "Mar 3 2025", amount: "$96.00" },
  { id: "INV-1938", date: "Mar 3 2024", amount: "$96.00" },
  { id: "INV-1835", date: "Mar 3 2023", amount: "$96.00" },
  { id: "INV-1732", date: "Mar 3 2022", amount: "$96.00" },
  { id: "INV-1629", date: "Mar 3 2021", amount: "$96.00" },
];

function CardGlyph() {
  return (
    <svg viewBox="0 0 52 34" className="h-[34px] w-[52px]" aria-hidden="true">
      <rect x="0.75" y="0.75" width="50.5" height="32.5" rx="5.25" fill="#ffffff" stroke="#c3cdc9" strokeWidth="1.5" />
      <rect x="0.75" y="8" width="50.5" height="6" fill="#e6f5f2" />
      <rect x="6" y="21" width="18" height="3" rx="1.5" fill="#c3cdc9" />
      <rect x="28" y="21" width="8" height="3" rx="1.5" fill="#dde4e1" />
    </svg>
  );
}

function UsageRow({ label, value, pct }: { label: string; value: string; pct: number }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[13px] text-foreground">{label}</span>
        <span className="font-mono text-[13px] text-foreground">{value}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Billing() {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar active="Settings" collapsible />

      <div className="flex min-w-0 flex-1 flex-col">
        <AppWorkspaceBar crumbs={["Settings", "Billing"]} search />

        <main className="flex min-h-0 flex-1 gap-5 overflow-hidden px-8 py-5">
          <SettingsNav active="Billing" />

          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <h1 className="text-[26px] font-semibold leading-none tracking-tight text-foreground">
              Subscription &amp; billing
            </h1>
            <p className="mt-2 font-mono text-[13px] text-muted-foreground">
              Manage your plan and payment details.
            </p>

            {/* Current plan */}
            <div className="relative mt-4 shrink-0 overflow-hidden rounded-2xl border border-hairline bg-white py-5 pl-7 pr-6">
              <span className="absolute left-0 top-0 h-full w-[4px] bg-primary" />
              <div className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                  <div className="flex items-center gap-3">
                    <span className="rounded-lg bg-primary px-2.5 py-1 font-mono text-[13px] text-primary-foreground">
                      Pro
                    </span>
                    <span className="text-[19px] font-semibold text-foreground">Pro — Annual</span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-3">
                    <span className="font-mono text-[30px] font-medium leading-none text-foreground">
                      $96
                    </span>
                    <span className="font-mono text-[14px] text-muted-foreground">/ year</span>
                    <span className="mx-3 h-5 w-px bg-hairline" />
                    <span className="font-mono text-[13px] text-muted-foreground">
                      renews Mar 3, 2026
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-[12.5px] text-muted-foreground">
                    Unlimited paths · All visualizers · Priority review
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <button className="h-11 rounded-xl border border-hairline bg-white px-5 font-sans text-[14px] text-foreground hover:bg-secondary">
                    Change plan
                  </button>
                  <div className="mt-3">
                    <button className="font-sans text-[13.5px] text-primary hover:underline">
                      Cancel subscription
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex min-h-0 flex-1 gap-4">
              <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
                {/* Payment method */}
                <div className="shrink-0 rounded-2xl border border-hairline bg-white px-6 py-5">
                  <h2 className="text-[17px] font-semibold text-foreground">Payment method</h2>
                  <div className="mt-4 flex items-center gap-4">
                    <CardGlyph />
                    <div className="min-w-0">
                      <div className="font-mono text-[15px] text-foreground">•••• 4242</div>
                      <div className="mt-0.5 font-mono text-[12.5px] text-muted-foreground">
                        Visa · exp 08/27
                      </div>
                    </div>
                    <span className="ml-auto rounded-md bg-primary-tint px-2.5 py-1 font-mono text-[11.5px] text-primary">
                      Default
                    </span>
                    <button className="h-10 rounded-xl border border-hairline bg-white px-5 font-sans text-[14px] text-foreground hover:bg-secondary">
                      Update
                    </button>
                  </div>
                </div>

                {/* Billing history */}
                <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-hairline bg-white px-6 py-5">
                  <h2 className="text-[17px] font-semibold text-foreground">Billing history</h2>
                  <table className="mt-3 w-full border-collapse">
                    <thead>
                      <tr className="border-b border-hairline">
                        {["Invoice", "Date", "Amount", "Status", ""].map((h, i) => (
                          <th
                            key={h || "act"}
                            className={`pb-2.5 font-mono text-[12px] font-normal text-muted-foreground ${
                              i === 4 ? "text-right" : "text-left"
                            }`}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {INVOICES.map((inv) => (
                        <tr key={inv.id} className="border-b border-hairline last:border-0">
                          <td className="py-2.5 font-mono text-[13px] text-foreground">{inv.id}</td>
                          <td className="py-2.5 font-mono text-[13px] text-muted-foreground">
                            {inv.date}
                          </td>
                          <td className="py-2.5 font-mono text-[13px] text-foreground">
                            {inv.amount}
                          </td>
                          <td className="py-2.5">
                            <span className="rounded-md bg-primary-tint px-2.5 py-1 font-mono text-[11.5px] text-primary">
                              Paid
                            </span>
                          </td>
                          <td className="py-2.5 text-right">
                            <button className="inline-flex items-center gap-1.5 font-mono text-[12.5px] text-primary hover:underline">
                              PDF <Download className="h-3.5 w-3.5" strokeWidth={2} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <button className="mx-auto mt-auto inline-flex items-center gap-2 pt-3 font-mono text-[13px] text-primary hover:underline">
                    View all invoices <ArrowRight className="h-4 w-4" strokeWidth={2} />
                  </button>
                </div>
              </div>

              {/* Usage rail */}
              <aside className="w-[320px] shrink-0 rounded-2xl border border-hairline bg-white px-6 py-5">
                <h2 className="text-[17px] font-semibold text-foreground">Usage this cycle</h2>
                <div className="mt-5 space-y-5">
                  <UsageRow label="Paths in progress" value="4" pct={62} />
                  <UsageRow label="Visualizer runs" value="320" pct={78} />
                </div>
                <div className="mt-8 border-t border-hairline pt-5">
                  <div className="font-mono text-[12.5px] text-muted-foreground">Next invoice:</div>
                  <div className="mt-2 font-mono text-[26px] font-medium leading-none text-foreground">
                    $96
                  </div>
                  <div className="mt-2 font-mono text-[12.5px] text-muted-foreground">
                    on Mar 3, 2026
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
