import type { LegalDocument } from "./types";
import { contactSentence } from "./site";

/**
 * Privacy policy and terms.
 *
 * Rule for editing: every sentence must describe something the code does today.
 * `src/content/__tests__/legal-content.test.ts` fails if either document starts
 * mentioning accounts, payments or services that do not exist.
 */
export const PRIVACY_POLICY: LegalDocument = {
  id: "privacy",
  title: "Privacy Policy",
  subtitle: "What Algora stores, where it is stored, and how to delete it.",
  version: "3.0.0",
  effectiveDate: "2026-12-27",
  lastUpdated: "2026-12-27",
  summaryMarkdown:
    "Algora has no accounts. Your progress, your code and your preferences are saved in this browser, on this device, and are not sent to us. You can download or reset them in Settings.",
  sections: [
    {
      id: "philosophy",
      title: "1. No accounts",
      summary: "You use Algora without signing up.",
      contentMarkdown:
        "Algora does not ask for an email address or a password. You can enter a name to be greeted by. It is optional and it stays in your browser.",
    },
    {
      id: "local-storage",
      title: "2. What is saved in your browser",
      summary: "Two saved entries in your browser's local storage.",
      contentMarkdown: "Algora saves its data with your browser's `localStorage`:",
      subsections: [
        {
          id: "storage-progress",
          title: "2.1 algora-progress",
          contentMarkdown:
            "Your XP, level, streak, daily activity, lessons and quizzes, solved questions, the last code you submitted for each question, review cards, quests, badges and bookmarks.",
        },
        {
          id: "storage-prefs",
          title: "2.2 algora-prefs",
          contentMarkdown:
            "Your name if you entered one, your code language, playback speed and display preferences.",
        },
      ],
    },
    {
      id: "zero-tracking",
      title: "3. Cookies, analytics and outside services",
      summary: "No advertising or analytics scripts. Fonts come from Google.",
      contentMarkdown:
        "Algora's own code sets no cookies and includes no advertising or analytics scripts.\n\n- **Fonts:** pages load their fonts from Google Fonts, so Google receives your IP address and browser details when a page opens.\n- **Hosting:** the company that hosts the site handles every request to it, and may keep server logs that include IP addresses.",
    },
    {
      id: "code-execution",
      title: "4. The code you write",
      summary: "Your code runs in your browser and is not sent to us.",
      contentMarkdown:
        "When you run or submit an answer, JavaScript and TypeScript run in a Web Worker inside your own browser. Your code is not uploaded. The last answer you submitted is saved in your browser so it is there when you come back.",
    },
    {
      id: "data-portability",
      title: "5. Download or delete your data",
      summary: "Both are in Settings.",
      contentMarkdown:
        "Because your data is only in your browser, you control it directly:\n\n- **Download:** the button in [Settings](/settings) saves everything Algora stores as a JSON file. There is no import yet.\n- **Reset progress:** the button in [Settings](/settings) sets your progress back to zero. It cannot be undone.\n- **Delete everything:** clear this site's data in your browser's own settings.\n\nClearing your browser's data also deletes your Algora progress. We have no copy, so we cannot restore it.",
    },
    {
      id: "rights-matrix",
      title: "6. Privacy rights",
      summary: "How rights such as access and deletion apply here.",
      contentMarkdown:
        "Depending on where you live, laws such as the GDPR or the CCPA may give you rights to see, move or delete personal data. We hold no learning data about you, so the buttons in [Settings](/settings) are how you do each of these.",
    },
    {
      id: "contact-dpo",
      title: "7. Changes and contact",
      summary: "How this policy changes and how to ask about it.",
      contentMarkdown: `If what Algora stores changes, this page will change with it, and the date at the top shows when.\n\n${contactSentence()}`,
    },
  ],
};

export const TERMS_OF_SERVICE: LegalDocument = {
  id: "terms",
  title: "Terms of Service",
  subtitle: "The terms for using Algora's visualizers, lessons and practice questions.",
  version: "3.0.0",
  effectiveDate: "2026-12-27",
  lastUpdated: "2026-12-27",
  summaryMarkdown:
    "Algora is free and nothing is for sale. The code you write is yours. Algora is a learning tool, provided as it is, with no promise about exams or interviews.",
  sections: [
    {
      id: "acceptance",
      title: "1. Using Algora",
      summary: "By using Algora you accept these terms.",
      contentMarkdown:
        "By using this site you accept these terms and the [Privacy Policy](/privacy). If you do not accept them, please do not use the site.",
    },
    {
      id: "educational-scope",
      title: "2. What Algora is for",
      summary: "A tool for learning algorithms.",
      contentMarkdown:
        "Algora shows algorithms step by step and checks answers to practice questions.\n\n- **The animations are teaching models.** Real programs differ in memory layout, speed and compiler behaviour.\n- **The checks are limited.** Passing every test here does not prove that an answer is correct or fast enough elsewhere. Time and memory limits are not measured.\n- **No promise of results.** Algora does not guarantee exam grades, interviews or job offers.",
    },
    {
      id: "intellectual-property",
      title: "3. Who owns what",
      summary: "Your code is yours.",
      contentMarkdown:
        "You keep ownership of the code you write in Algora. We claim no rights over it.\n\nThe Algora name, lessons and animations belong to their owners. These terms do not give you a licence to republish them.",
    },
    {
      id: "acceptable-use",
      title: "4. Fair use",
      summary: "Do not damage the site or use it to attack others.",
      contentMarkdown:
        "Please do not try to disrupt the site, overload it, or use it to attack other people or systems.",
    },
    {
      id: "subscriptions-billing",
      title: "5. Price",
      summary: "Algora is free.",
      contentMarkdown:
        "Everything on Algora today is free. The site takes no payments and never asks for card details. If a paid plan is ever added, these terms will be updated before it is sold.",
    },
    {
      id: "service-availability",
      title: "6. Your progress and availability",
      summary: "Progress lives in your browser, and the site can change or stop.",
      contentMarkdown:
        "Your progress is saved only in your browser. It does not move between devices, and it is lost if you clear your browser's data.\n\nThe site may change, be unavailable or stop at any time.",
    },
    {
      id: "liability-disclaimer",
      title: "7. No warranty",
      summary: "Algora is provided as it is.",
      contentMarkdown:
        "As far as the law allows, Algora is provided as it is, without warranties of any kind, and the people who run it are not liable for losses that come from using it. Nothing here limits rights that the law does not allow to be limited.",
    },
    {
      id: "contact-legal",
      title: "8. Changes and contact",
      summary: "How these terms change and how to ask about them.",
      contentMarkdown: `If these terms change, this page will change with them, and the date at the top shows when.\n\n${contactSentence()}`,
    },
  ],
};

export const LEGAL_DOCUMENTS: Record<"privacy" | "terms", LegalDocument> = {
  privacy: PRIVACY_POLICY,
  terms: TERMS_OF_SERVICE,
};
