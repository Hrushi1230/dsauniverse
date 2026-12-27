import { expect, test, type Page } from "@playwright/test";
import { referenceSolutions } from "../src/lib/__tests__/referenceSolutions";

/** Grading through the real page: real Worker, real structured clone, real timeout. */

async function open(page: Page, slug: string): Promise<void> {
  await page.goto(`/practice/${slug}`);
  // The timer only ticks after hydration, so typing is safe from here on. (It is in the
  // page but hidden on phones.)
  await expect(page.getByText("00:01")).toBeAttached({ timeout: 25_000 });
}

async function submit(page: Page, code: string): Promise<void> {
  await page.getByLabel("Solution code editor").fill(code);
  await page.getByRole("button", { name: "Submit" }).click();
}

for (const slug of [
  "sort-colors",
  "first-bad-version",
  "min-stack",
  "clone-graph",
  "group-anagrams",
  "daily-temperatures",
  "selection-sort-k-passes",
  "count-smaller-numbers",
  "build-min-heap",
]) {
  test(`${slug}: a correct answer is accepted`, async ({ page }) => {
    await open(page, slug);
    await submit(page, referenceSolutions[slug]!);
    await expect(page).toHaveURL(/\/practice\/results/);
  });
}

test("a wrong answer is rejected and says why", async ({ page }) => {
  await open(page, "clone-graph");
  await submit(page, "function cloneGraph(node) { return node; }");
  await expect(page.getByText(/Not a deep copy/).first()).toBeVisible();
  await expect(page).toHaveURL(/clone-graph/);
});

test("an endless loop is stopped", async ({ page }) => {
  await open(page, "climbing-stairs");
  await submit(page, "function climbStairs(n) { while (true) {} }");
  await expect(page.getByText(/Timed out after/).first()).toBeVisible({ timeout: 8_000 });
});

test("the editor opens in a language that runs, and Python costs no attempt", async ({ page }) => {
  await open(page, "coin-change");
  await expect(page.getByLabel("Solution code editor")).toHaveValue(/^function coinChange/);
  await page.getByRole("button", { name: "JavaScript" }).click();
  await page.getByRole("option", { name: /Python/ }).click();
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText(/Python can't be run here yet/).first()).toBeVisible();
  await expect(page.getByText("+100 XP")).toBeVisible();
  await expect(page.getByText(/\d+ attempts? ·/)).toHaveCount(0);
});

for (const [width, height] of [
  [360, 640],
  [844, 390],
] as const) {
  test(`play controls stay on a ${width}x${height} phone screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, "coin-change");
    await page.getByRole("button", { name: "Visualize" }).click();
    const canvas = page.locator('svg[role="img"]').first();
    await expect(canvas).toBeVisible();
    const next = page.getByLabel("Next step (→)");
    await expect(next).toBeInViewport({ ratio: 1 });
    await canvas.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top));
    await expect(next).toBeInViewport({ ratio: 1 });
    await next.click();
    await expect(page.getByText(/^step 2 \//i).first()).toBeAttached();
    // Past the player, the controls leave with it and never cover Run or Submit.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(next).not.toBeInViewport();
    await page.getByRole("button", { name: "Run", exact: true }).click();
  });
}

for (const [lesson, question] of [
  ["selection-sort", "selection-sort-k-passes"],
  ["counting-sort", "count-smaller-numbers"],
  ["heap-insert", "build-min-heap"],
] as const) {
  test(`${lesson}: Practice opens its question, and Randomize always gives a run`, async ({
    page,
  }) => {
    await page.goto(`/algorithms/${lesson}`);
    await expect(page.locator('svg[role="img"]').first()).toBeVisible({ timeout: 25_000 });
    await page.getByRole("tab", { name: "Input" }).click();
    const box = page.locator('[id^="field-"]').first();
    for (let i = 0; i < 5; i += 1) {
      const before = await box.inputValue();
      await page.getByRole("button", { name: "Randomize" }).click();
      await expect(box).not.toHaveValue(before);
      await expect(page.getByRole("alert")).toHaveCount(0);
    }
    await page
      .getByRole("main")
      .getByRole("link", { name: /^Practice/ })
      .or(page.getByRole("button", { name: /^Practice/ }))
      .last()
      .click();
    await expect(page).toHaveURL(new RegExp(`/practice/${question}`));
  });
}
