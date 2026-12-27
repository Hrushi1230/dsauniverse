import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { SiteFooter, SiteNav } from "@/components/site-chrome";
import { CONTACT_EMAIL } from "@/data/site";

export const Route = createFileRoute("/contact")({
  component: ContactPage,
  head: () => ({
    meta: [
      { title: "Contact — Algora" },
      { name: "description", content: "How to get in touch about Algora." },
      { property: "og:title", content: "Contact — Algora" },
      { property: "og:description", content: "How to get in touch about Algora." },
      { property: "og:type", content: "website" },
    ],
  }),
});

function ContactPage() {
  return (
    <div className="min-h-screen bg-paper text-foreground">
      <SiteNav />
      <main id="main-content" className="mx-auto max-w-[760px] px-6 pb-16 pt-16 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary-tint px-3 py-1 font-mono text-[11px] tracking-wider text-primary">
          CONTACT
        </div>
        <h1 className="mt-6 font-sans text-[40px] leading-[1.1] tracking-[-0.02em] text-foreground sm:text-[56px]">
          Get in touch
        </h1>
        <div className="mt-10 rounded-2xl border border-hairline bg-card p-8">
          <Mail className="mx-auto size-7 text-primary" strokeWidth={1.5} />
          {CONTACT_EMAIL ? (
            <>
              <p className="mt-4 font-sans text-[16px] leading-[1.6] text-muted-foreground">
                Found a mistake, or have a question? Send an email.
              </p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="mt-4 inline-flex min-h-11 items-center font-sans text-[17px] text-primary underline underline-offset-4"
              >
                {CONTACT_EMAIL}
              </a>
            </>
          ) : (
            <p className="mt-4 font-sans text-[16px] leading-[1.6] text-muted-foreground">
              There is no public contact address yet. It will be published on this page.
            </p>
          )}
        </div>
        <Link
          to="/explore"
          className="mt-8 inline-flex min-h-11 items-center rounded-lg bg-primary px-6 font-sans text-[15px] font-medium text-primary-foreground hover:bg-primary-glow"
        >
          Explore algorithms
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
