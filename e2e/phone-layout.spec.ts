import { expect, test } from "@playwright/test";

/** App pages on small screens: nothing cut off, nothing overlapping, menu reachable. */

const PAGES = [
  "/dashboard",
  "/explore",
  "/practice",
  "/review",
  "/leagues",
  "/achievements",
  "/quests",
  "/mastery-map",
  "/settings",
  "/notifications",
  "/practice/results",
];

/** A learner with long values everywhere, so rows are as crowded as they get. */
function seedBusyLearner(): void {
  const now = new Date().toISOString();
  const past = "2026-01-01T00:00:00.000Z";
  const card = { ease: 2.5, intervalDays: 1, dueISO: past, reps: 1, lapses: 0 };
  const algorithm = (masteryPct: number) => ({
    status: "learning",
    stepsWatched: 9,
    lessonDone: true,
    quizScore: 100,
    problemsSolved: [],
    lastSeenISO: past,
    masteryPct,
  });
  const write = (key: string, version: number, state: object) =>
    localStorage.setItem(key, JSON.stringify({ version, state }));
  write("algora-prefs", 3, { profile: { fullName: "Maximiliana Featherstonehaugh" } });
  write("algora-progress", 2, {
    xp: 123456,
    level: 47,
    streak: { current: 365, longest: 365, lastActiveISO: now, freezesLeft: 12 },
    problems: {
      "climbing-stairs": {
        attempts: 2,
        solvedAt: now,
        bestRuntimeMs: 12,
        lastCode: { js: "", ts: "", py: "" },
      },
    },
    activity: { [now.slice(0, 10)]: { xp: 1234, minutes: 95, steps: 9, solved: 4 } },
    reviewCards: { bfs: card, "bubble-sort": card },
    algorithms: { "bubble-sort": algorithm(70), "linear-search": algorithm(100) },
  });
}

/** Visible text that leaves the screen or sits on top of other text. */
function layoutFaults(): string[] {
  type Box = { text: string; el: Element; l: number; r: number; t: number; b: number };
  const boxes: Box[] = [];
  const faults = new Set<string>();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement!;
    const text = node.textContent!.trim().slice(0, 30);
    if (!text || el.closest("svg, script, style, [data-sonner-toaster]")) continue;
    if (getComputedStyle(el).visibility === "hidden") continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (rect.width < 2 || rect.height < 2) continue;
      const box = { text, el, l: rect.left, r: rect.right, t: rect.top, b: rect.bottom };
      let scrollsSideways = false;
      let hidden = false;
      let cutByCard = false;
      for (let p: Element | null = el; p; p = p.parentElement) {
        const style = getComputedStyle(p);
        if (style.overflowX === "visible") continue;
        const clip = p.getBoundingClientRect();
        if (clip.width <= 1) hidden = true; // screen-reader-only text
        if (style.textOverflow === "ellipsis") box.r = Math.min(box.r, clip.right);
        if (/auto|scroll/.test(style.overflowX) && p.tagName !== "MAIN") scrollsSideways = true;
        const clips = /hidden|clip/.test(style.overflowX) && clip.width > 1;
        if (clips && !scrollsSideways && box.r > clip.right + 2) cutByCard = true;
        if (box.t + 4 > clip.bottom || box.b - 4 < clip.top || box.l + 3 > clip.right) {
          if (scrollsSideways || box.l + 3 <= clip.right) hidden = true;
        }
      }
      if (hidden) continue;
      if (!scrollsSideways && (box.r > innerWidth + 1 || box.l < -1))
        faults.add(`cut off: ${text}`);
      boxes.push(box);
    }
  }
  boxes.forEach((a, i) =>
    boxes.slice(i + 1).forEach((b) => {
      const x = Math.min(a.r, b.r) - Math.max(a.l, b.l);
      const y = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      if (a.el !== b.el && x > 3 && y > 4) faults.add(`overlap: ${a.text} / ${b.text}`);
    }),
  );
  const main = document.querySelector("main")!;
  if (main.scrollWidth > main.clientWidth) faults.add("page scrolls sideways");
  if (getComputedStyle(main).overflowY === "hidden" && main.scrollHeight > main.clientHeight + 2)
    faults.add("page bottom cannot be reached");
  return [...faults];
}

for (const [width, height] of [
  [360, 640],
  [390, 844],
  [844, 390],
  [768, 1024],
  [1024, 768],
] as const) {
  test(`app pages fit a ${width}x${height} screen`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    await page.addInitScript(seedBusyLearner);
    for (const path of PAGES) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      await expect(page.getByLabel("Settings").first()).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(layoutFaults), path).toEqual([]);
    }
  });
}

test("the menu opens, navigates and closes on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/explore");
  await page.waitForLoadState("networkidle");
  const sidebar = page.getByRole("complementary", { name: "Sidebar" });
  const toggle = page.getByRole("button", { name: "Toggle navigation" });
  await expect(sidebar).toBeHidden();
  await toggle.click();
  await expect(sidebar).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sidebar).toBeHidden();

  await toggle.click();
  await sidebar.getByRole("button", { name: "Collapse" }).click();
  await expect(sidebar).toBeHidden();

  await toggle.click();
  await sidebar.getByRole("link", { name: "Achievements" }).click();
  await expect(page).toHaveURL(/\/achievements/);
  await expect(sidebar).toBeHidden();
});
