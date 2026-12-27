import { expect, test } from "@playwright/test";
import { referenceSolutions } from "../src/lib/__tests__/referenceSolutions";
import { algorithms } from "../src/data/algorithms";
import { PREVIEW_IMAGE } from "../src/data/site";
import { UNBUILT_PAGES } from "../src/lib/unbuilt";

/** Everything the site offers must work, and nothing may claim what does not exist. */

const INVENTED =
  /stripe|\$9\b|\$96|\$12\b|refund|money-back|2 devices|two-factor|verification code|4\.9|60fps|trusted by|georgia tech|bootcamp grad|demotion zone|single sign-on|\bSSO\b|upgrade to pro|go pro|no credit card|cancel anytime|forgot password|continue with google|diamond league|arjun rao|ada lovelace|ananya replied/i;

const PUBLIC = [
  "/",
  "/auth",
  "/pricing",
  "/contact",
  "/privacy",
  "/terms",
  "/visualizer",
  "/paths",
];
const APP = [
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
];

test("pages for features that do not exist send visitors somewhere real", async ({ page }) => {
  test.setTimeout(120_000);
  for (const [from, to] of Object.entries(UNBUILT_PAGES)) {
    await page.goto(from);
    await expect.poll(() => new URL(page.url()).pathname, { message: from }).toBe(to);
  }
});

test("no page claims something that does not exist", async ({ page }) => {
  test.setTimeout(180_000);
  for (const path of [...PUBLIC, ...APP]) {
    await page.goto(path);
    await expect(page.locator("main").first()).toBeVisible();
    const text = await page.locator("body").innerText();
    expect(text.match(INVENTED)?.[0], path).toBeUndefined();
    expect(await page.locator('a[href="#"], a:not([href])').count(), `dead links on ${path}`).toBe(
      0,
    );
    expect(await page.locator('input[type="password"], input[type="email"]').count(), path).toBe(0);
  }
});

test("every quoted lesson count is the number of lessons a student can open", async ({ page }) => {
  let quoted = 0;
  for (const path of ["/", "/auth", "/pricing", "/visualizer"]) {
    await page.goto(path);
    await expect(page.locator("main").first()).toBeVisible();
    const text = await page.locator("body").innerText();
    for (const [, count] of text.matchAll(/(\d+)\s+lessons\b/gi)) {
      expect(Number(count), path).toBe(algorithms.length);
      quoted++;
    }
  }
  expect(quoted).toBeGreaterThanOrEqual(3);
});

test("a shared link shows one large preview picture", async ({ page, request }) => {
  for (const path of ["/", "/explore", "/algorithms/bubble-sort", "/practice/two-sum"]) {
    const html = await (await request.get(path)).text();
    expect(html.match(/property="og:image"/g), path).toHaveLength(1);
    expect(html, path).toContain(`property="og:image" content="${PREVIEW_IMAGE.url}"`);
    expect(html.match(/name="twitter:card" content="[^"]+"/g), path).toEqual([
      'name="twitter:card" content="summary_large_image"',
    ]);
  }
  await page.goto("/");
  const size = await page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  }, new URL(PREVIEW_IMAGE.url).pathname);
  expect(size).toEqual([PREVIEW_IMAGE.width, PREVIEW_IMAGE.height]);
});

test("starting needs only a name, which the app then uses", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("main").getByRole("link", { name: "Start free" }).first().click();
  await page.getByLabel(/What should we call you/).fill("Sam Lee");
  await page.getByRole("button", { name: "Start learning" }).click();
  await expect(page).toHaveURL(/\/explore/);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome, Sam");
});

test("a new visitor starts at zero, and the first solved question counts", async ({ page }) => {
  test.setTimeout(120_000);
  const h1 = page.getByRole("heading", { level: 1 });
  await page.goto("/dashboard");
  await page.waitForLoadState("networkidle");
  await expect(h1).toContainText("Welcome, Learner");
  await expect(page.getByText("Streak · 0 days")).toBeVisible();
  await expect(page.getByText("0 / 100 XP", { exact: true })).toBeVisible();
  await page.goto("/achievements");
  await expect(page.getByText(/^0 of \d+ badges earned/)).toBeVisible();
  await page.goto("/mastery-map");
  for (const label of ["Mastered", "In progress"]) {
    const tile = page
      .locator("main .rounded-2xl")
      .filter({ hasText: new RegExp(`^${label}\\s*\\d+$`) });
    await expect(tile).toHaveText(`${label}0`);
  }

  await page.goto("/practice/climbing-stairs");
  await expect(page.getByText("00:01")).toBeAttached({ timeout: 25_000 });
  await page.getByLabel("Solution code editor").fill(referenceSolutions["climbing-stairs"]!);
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page).toHaveURL(/\/practice\/results/);
  await page.goto("/dashboard");
  await expect(h1).toContainText("Welcome back, Learner");
  await expect(page.getByText("Streak · 1 day", { exact: true })).toBeVisible();
  await expect(page.getByText("0 / 100 XP", { exact: true })).toHaveCount(0);
});

test("settings: reduce motion, download and reset do what they say", async ({ page }) => {
  await page.goto("/settings");
  await page.waitForLoadState("networkidle");

  await page.getByRole("switch", { name: "Reduce motion" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-reduced-motion", "true");

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download" }).click(),
  ]);
  const chunks: Buffer[] = [];
  for await (const chunk of await download.createReadStream()) chunks.push(chunk as Buffer);
  const saved = JSON.parse(Buffer.concat(chunks).toString("utf-8"));
  expect(saved.preferences.state.reducedMotion).toBe(true);

  await page.evaluate(() => {
    const saved = JSON.parse(localStorage.getItem("algora-progress") ?? '{"version":2}');
    saved.state = { ...saved.state, xp: 250, level: 2 };
    localStorage.setItem("algora-progress", JSON.stringify(saved));
  });
  await page.reload();
  await page.waitForLoadState("networkidle");
  const readXp = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("algora-progress") ?? "{}").state?.xp);
  await page.getByRole("button", { name: "Reset…" }).click();
  await page.getByRole("button", { name: "Keep it" }).click();
  expect(await readXp()).toBe(250);
  await page.getByRole("button", { name: "Reset…" }).click();
  await page.getByRole("button", { name: "Reset progress" }).click();
  await expect.poll(readXp).toBe(0);
});

test("the site icon exists", async ({ request }) => {
  for (const icon of ["/favicon.ico", "/favicon.svg"]) {
    const res = await request.get(icon);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/");
  }
});
