import * as fs from "node:fs";
import * as path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PRIVACY_POLICY,
  TERMS_OF_SERVICE,
  LEGAL_DOCUMENTS,
  getLegalDocument,
  getLegalDocuments,
  fetchLegalDocument,
  fetchLegalDocuments,
} from "../legal";
import { CONTACT_EMAIL, contactSentence } from "@/data/site";
import { LegalDocumentSchema } from "../schemas";
import { getFooterLinkTarget, FOOTER_ROUTE_MAP } from "../nav";

describe("Legal Content & Schema Validation (S10.7 & S6.7)", () => {
  it("validates Privacy Policy against LegalDocumentSchema", () => {
    const result = LegalDocumentSchema.safeParse(PRIVACY_POLICY);
    expect(result.success).toBe(true);
    if (!result.success) {
      console.error(result.error);
    }
  });

  it("validates Terms of Service against LegalDocumentSchema", () => {
    const result = LegalDocumentSchema.safeParse(TERMS_OF_SERVICE);
    expect(result.success).toBe(true);
    if (!result.success) {
      console.error(result.error);
    }
  });

  it("enforces zero-placeholder policy across all legal documents (S10.7)", () => {
    const placeholderRegex = /\b(lorem\s+ipsum|placeholder|\[insert\s+|\[company\s+|TODO|TBD)\b/i;

    for (const doc of Object.values(LEGAL_DOCUMENTS)) {
      expect(placeholderRegex.test(doc.summaryMarkdown)).toBe(false);
      expect(doc.summaryMarkdown.length).toBeGreaterThan(50);

      for (const section of doc.sections) {
        expect(placeholderRegex.test(section.title)).toBe(false);
        expect(placeholderRegex.test(section.contentMarkdown)).toBe(false);
        expect(section.contentMarkdown.length).toBeGreaterThan(20);

        if (section.subsections) {
          for (const sub of section.subsections) {
            expect(placeholderRegex.test(sub.title)).toBe(false);
            expect(placeholderRegex.test(sub.contentMarkdown)).toBe(false);
            expect(sub.contentMarkdown.length).toBeGreaterThan(20);
          }
        }
      }
    }
  });

  const textOf = (doc: typeof PRIVACY_POLICY): string =>
    [
      doc.subtitle,
      doc.summaryMarkdown,
      ...doc.sections.flatMap((s) => [
        s.title,
        s.summary ?? "",
        s.contentMarkdown,
        ...(s.subsections?.flatMap((sub) => [sub.title, sub.contentMarkdown]) ?? []),
      ]),
    ].join(" ");

  it("names every key the stores really save under, and no other", () => {
    const named = new Set(textOf(PRIVACY_POLICY).match(/algora-[a-z]+/g));
    const saved = new Set<string>();
    for (const file of ["progressStore.ts", "prefsStore.ts"]) {
      const code = fs.readFileSync(path.resolve(__dirname, "../../stores", file), "utf-8");
      for (const m of code.matchAll(/name: "(algora-[a-z]+)"/g)) saved.add(m[1]!);
    }
    expect(saved.size).toBe(2);
    expect(named).toEqual(saved);
  });

  it("discloses where code runs and that Google serves the fonts", () => {
    const text = textOf(PRIVACY_POLICY);
    expect(text).toContain("Web Worker");
    expect(text).toContain("Google Fonts");
  });

  it("says the learner owns their code and that Algora is free", () => {
    const text = textOf(TERMS_OF_SERVICE);
    expect(text).toContain("ownership of the code you write");
    expect(text).toContain("is free");
  });

  it("does not describe accounts, payments or services that do not exist", () => {
    const invented =
      /stripe|algora-auth|danger zone|argon2|aes-256|tls 1\.3|uptime|money-back|refund|arbitration|montgomery|\binc\.|data protection officer|cloud (backup|sync|store|database)|pro subscription|campus licen/i;
    for (const doc of Object.values(LEGAL_DOCUMENTS)) expect(textOf(doc)).not.toMatch(invented);
  });

  it("only shows an email address when one is configured", () => {
    const addresses = Object.values(LEGAL_DOCUMENTS)
      .map(textOf)
      .join(" ")
      .match(/[\w.+-]+@[\w-]+\.\w+/g);
    expect(new Set(addresses ?? [])).toEqual(new Set(CONTACT_EMAIL ? [CONTACT_EMAIL] : []));
    expect(contactSentence("hello@site.test")).toContain("mailto:hello@site.test");
    expect(contactSentence(null)).toContain("does not have a public contact address");
  });

  it("provides synchronous and asynchronous legal accessors (S10.2)", async () => {
    expect(getLegalDocument("privacy").id).toBe("privacy");
    expect(getLegalDocument("terms").id).toBe("terms");
    expect(getLegalDocuments()).toHaveLength(2);

    const asyncPrivacy = await fetchLegalDocument("privacy");
    expect(asyncPrivacy?.id).toBe("privacy");

    const asyncTerms = await fetchLegalDocument("terms");
    expect(asyncTerms?.id).toBe("terms");

    const asyncDocs = await fetchLegalDocuments();
    expect(asyncDocs).toHaveLength(2);
  });

  it("maps footer link labels to valid application routes", () => {
    expect(getFooterLinkTarget("Terms")).toBe("/terms");
    expect(getFooterLinkTarget("Privacy")).toBe("/privacy");
    expect(getFooterLinkTarget("Contact")).toBe("/contact");
    expect(getFooterLinkTarget("Pricing")).toBe("/pricing");
    expect(getFooterLinkTarget("Visualizer")).toBe("/visualizer");
    expect(getFooterLinkTarget("Paths")).toBe("/paths");
    expect(getFooterLinkTarget("NonExistent")).toBe("/");
  });
});
