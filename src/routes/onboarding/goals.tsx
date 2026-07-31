import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Check, Lightbulb, Target, Trophy } from "lucide-react";
import {
  OnboardingFooter,
  OnboardingTopBar,
  StepBadge,
  TealPeriod,
} from "@/components/onboarding-chrome";

export const Route = createFileRoute("/onboarding/goals")({
  component: GoalsPage,
  head: () => ({
    meta: [
      { title: "Learning goals — Algora onboarding" },
      {
        name: "description",
        content:
          "Step 1 of 3: pick your learning goals, weekly time commitment, and experience level so Algora can shape the right path.",
      },
      { property: "og:title", content: "Learning goals — Algora onboarding" },
      {
        property: "og:description",
        content:
          "Step 1 of 3: pick your learning goals so Algora can build a personalized algorithm-learning path.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const GOALS = [
  {
    icon: Target,
    title: "Interview prep",
    body: "Crack FAANG-style DS&A questions.",
    selected: true,
  },
  {
    icon: BookOpen,
    title: "Ace my coursework",
    body: "Keep up with CS classes and exams.",
    selected: true,
  },
  {
    icon: Trophy,
    title: "Competitive programming",
    body: "Train speed and pattern recognition.",
    selected: false,
  },
  {
    icon: Lightbulb,
    title: "Curiosity & fundamentals",
    body: "Truly understand how algorithms work.",
    selected: false,
  },
];

function Segmented({ options, active }: { options: string[]; active: string }) {
  return (
    <div className="inline-flex overflow-hidden rounded-xl border border-hairline bg-white">
      {options.map((option, i) => (
        <button
          key={option}
          type="button"
          className={[
            "h-10 px-6 font-mono text-[13px] transition-colors",
            i > 0 ? "border-l border-hairline" : "",
            option === active
              ? "bg-primary text-primary-foreground"
              : "text-foreground hover:bg-secondary",
          ].join(" ")}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function GoalsPage() {
  return (
    <div className="flex h-screen flex-col overflow-hidden bg-paper text-foreground">
      <OnboardingTopBar current={1} right={<Link to="/paths">Skip for now</Link>} />

      <main className="flex flex-1 min-h-0 items-center justify-center overflow-hidden px-6">
        <div className="w-full max-w-[920px] rounded-2xl border border-hairline bg-white px-10 py-7 shadow-sm">
          <StepBadge>STEP 1 OF 3</StepBadge>

          <h1 className="mt-4 font-sans text-[34px] font-semibold leading-[1.1] tracking-[-0.025em] text-foreground">
            What brings you to Algora?
            <TealPeriod />
          </h1>
          <p className="mt-2 font-mono text-[14px] text-muted-foreground">
            Pick your goals so we can shape the right path. Choose all that apply.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-4">
            {GOALS.map(({ icon: Icon, title, body, selected }) => (
              <button
                key={title}
                type="button"
                className={[
                  "flex items-center gap-4 rounded-xl border px-5 py-4 text-left transition-colors",
                  selected
                    ? "border-primary bg-primary-tint/50"
                    : "border-hairline bg-white hover:bg-secondary/60",
                ].join(" ")}
              >
                <Icon className="h-7 w-7 shrink-0 text-primary" strokeWidth={1.6} />
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] font-semibold text-foreground">{title}</div>
                  <div className="mt-0.5 text-[13px] text-muted-foreground">{body}</div>
                </div>
                {selected ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                    <Check className="h-3 w-3 text-primary-foreground" strokeWidth={3} />
                  </span>
                ) : (
                  <span className="h-5 w-5 rounded-full border border-hairline" />
                )}
              </button>
            ))}
          </div>

          <div className="mt-6">
            <div className="font-mono text-[13px] text-foreground">Weekly time commitment</div>
            <div className="mt-2">
              <Segmented
                options={["Casual · 1–2h", "Steady · 3–5h", "Focused · 6–9h", "Intense · 10h+"]}
                active="Steady · 3–5h"
              />
            </div>
          </div>

          <div className="mt-5">
            <div className="font-mono text-[13px] text-foreground">Experience level</div>
            <div className="mt-2">
              <Segmented
                options={["Beginner", "Intermediate", "Advanced"]}
                active="Intermediate"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-hairline pt-5">
            <button
              type="button"
              disabled
              className="h-11 rounded-xl border border-hairline bg-white px-8 font-mono text-[14px] text-muted-foreground/60"
            >
              Back
            </button>
            <Link
              to="/onboarding/assessment"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-8 font-mono text-[14px] font-medium text-primary-foreground transition-colors hover:bg-primary-glow"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>

      <OnboardingFooter middle="Personalizing your experience" />
    </div>
  );
}
