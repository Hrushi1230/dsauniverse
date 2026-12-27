import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { SiteFooter, SiteNav } from "@/components/site-chrome";
import { algorithms } from "@/content/algorithms";
import { lessons } from "@/content/lessons";
import { problems } from "@/content/problems";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
  head: () => ({
    meta: [
      { title: "Pricing — Algora" },
      {
        name: "description",
        content: "Algora is free. Nothing is for sale and no card is needed.",
      },
      { property: "og:title", content: "Pricing — Algora" },
      {
        property: "og:description",
        content: "Algora is free. Nothing is for sale and no card is needed.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
});

const INCLUDED = [
  `${algorithms.length} algorithms and ${lessons.length} lessons`,
  `${problems.length} practice questions, each with its own animation`,
  "Answer checking for JavaScript and TypeScript",
  "Spaced-repetition review",
  "Mastery map, streaks, quests and badges",
  "Weekly practice league against simulated learners",
];

const QUESTIONS = [
  {
    q: "Do I need an account?",
    a: "No. Your progress is saved in your browser, so you can start straight away.",
  },
  {
    q: "Will my progress follow me to another device?",
    a: "Not yet. It stays in the browser you used, and clearing that browser's data deletes it.",
  },
  {
    q: "Is there a paid plan or a campus plan?",
    a: "No. If one is ever added, its price and what it includes will be shown here first.",
  },
];

function PricingPage() {
  return (
    <div className="min-h-screen bg-paper text-foreground">
      <SiteNav active="Pricing" />
      <main id="main-content" className="px-6 pb-16 pt-16">
        <div className="mx-auto max-w-[760px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary-tint px-3 py-1 font-mono text-[11px] tracking-wider text-primary">
            PRICING
          </div>
          <h1 className="mt-6 font-sans text-[40px] leading-[1.08] tracking-[-0.02em] text-foreground sm:text-[60px]">
            Algora is free
            <span className="ml-1 inline-block h-3 w-3 translate-y-[-2px] bg-primary" />
          </h1>
          <p className="mt-5 font-sans text-[16px] text-muted-foreground">
            Nothing is for sale. No account and no card needed.
          </p>
        </div>

        <section
          aria-label="What is included"
          className="mx-auto mt-10 max-w-[560px] rounded-2xl border border-hairline bg-card p-8"
        >
          <div className="font-mono text-[42px] leading-none tracking-tight text-foreground">
            $0
          </div>
          <div className="mt-3 font-sans text-sm text-muted-foreground">
            Everything on the site today
          </div>
          <div className="my-6 h-px bg-hairline" />
          <ul className="space-y-3">
            {INCLUDED.map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 font-sans text-[14.5px] text-foreground"
              >
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10">
                  <Check className="size-3 text-primary" strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Link
            to="/auth"
            className="mt-8 flex h-12 items-center justify-center rounded-xl bg-primary font-sans text-sm font-medium text-primary-foreground hover:bg-primary-glow"
          >
            Start free
          </Link>
        </section>

        <section className="mx-auto mt-14 max-w-[760px]">
          <h2 className="text-center font-sans text-[30px] tracking-[-0.02em] text-foreground">
            Questions
          </h2>
          <dl className="mt-6 divide-y divide-hairline rounded-2xl border border-hairline bg-card">
            {QUESTIONS.map(({ q, a }) => (
              <div key={q} className="px-6 py-5">
                <dt className="font-sans text-[15px] font-medium text-foreground">{q}</dt>
                <dd className="mt-1.5 font-sans text-[14.5px] leading-[1.6] text-muted-foreground">
                  {a}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
