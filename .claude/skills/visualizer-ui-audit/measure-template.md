# Playwright measurement template (copy to `e2e/zz-audit.spec.ts`, delete afterwards)

Adapt `URL`, `STEPS` and the open-Visualize block. On `/algorithms/<slug>` there is no Visualize
tab: just wait for the `svg[role="img"]`. On `/practice/<slug>` wait for `textarea`, then click
the Visualize tab until the canvas appears (clicks before hydration are lost).

```ts
import { test } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

const URL = "/practice/<slug>";
const VIEWPORTS: Array<[number, number]> = [[1440, 900], [1280, 720], [390, 844]];
const STEPS = [3, 10, 25]; // forward presses from step 1: early, middle, late

for (const [w, h] of VIEWPORTS) {
  for (const steps of STEPS) {
    test(`${w}x${h} step+${steps}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.setViewportSize({ width: w, height: h });
      await page.goto(URL);
      if (URL.startsWith("/practice")) {
        await page.locator("textarea").waitFor({ timeout: 30_000 });
        for (let i = 0; i < 10; i++) {
          await page.getByRole("button", { name: "Visualize", exact: true }).click();
          if (await page.locator('svg[role="img"], [role="img"]').first().isVisible().catch(() => false)) break;
          await page.waitForTimeout(800);
        }
      } else {
        await page.locator('svg[role="img"]').first().waitFor({ timeout: 30_000 });
      }
      await page.waitForTimeout(700);
      for (let i = 0; i < steps; i++) {
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(80);
      }
      await page.waitForTimeout(800); // let the step's motion finish

      const m = await page.evaluate(() => {
        const svg = document.querySelector('svg[role="img"]') as SVGElement | null;
        const card = document.querySelector('section[aria-label="What is happening"]')!.getBoundingClientRect();
        const rect = svg?.getBoundingClientRect();
        const shapes = svg
          ? [...svg.querySelectorAll("rect, circle, text")].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0)
          : [];
        const underCard = shapes.filter((r) => r.bottom > card.top + 1 && r.top < card.bottom).length;
        const texts = svg ? [...svg.querySelectorAll("text")].map((t) => t.getBoundingClientRect().height).filter((x) => x > 0) : [];
        // controls clipped by an overflow:hidden ancestor
        const clipped: string[] = [];
        for (const sel of ['button[aria-label^="Next step"]', "[role=slider]"]) {
          const el = document.querySelector(sel);
          if (!el) { clipped.push(sel + " missing"); continue; }
          const r = el.getBoundingClientRect();
          for (let a = el.parentElement; a; a = a.parentElement) {
            const cs = getComputedStyle(a);
            if (cs.overflowX === "hidden" || cs.overflowY === "hidden") {
              const ar = a.getBoundingClientRect();
              if (r.top < ar.top - 1 || r.bottom > ar.bottom + 1 || r.left < ar.left - 1 || r.right > ar.right + 1) clipped.push(sel);
            }
          }
        }
        // text-on-text overlap inside the drawing
        const labels = svg ? [...svg.querySelectorAll("text")].map((t) => t.getBoundingClientRect()).filter((r) => r.width > 0) : [];
        let textOverlaps = 0;
        for (let i = 0; i < labels.length; i++) for (let j = i + 1; j < labels.length; j++) {
          const a = labels[i]!, b = labels[j]!;
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) textOverlaps++;
        }
        return {
          drawing: rect ? `${Math.round(rect.width)}x${Math.round(rect.height)}` : "none (non-svg frame)",
          underCard, clipped, textOverlaps,
          minTextPx: texts.length ? Math.round(Math.min(...texts)) : null,
          hOverflow: document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      console.log(`${w}x${h} +${steps}`, JSON.stringify(m), "errors", errors.length);
      await page.screenshot({ path: join(tmpdir(), `audit-${w}x${h}-${steps}.png`) });
    });
  }
}
```

Add these two checks (the SVG-only version cannot see them):

```ts
// 1. Stability: record the array/graph top edge at every step; it must not move.
//    cells = [...svg.querySelectorAll('rect[rx="8"]')]; top = Math.min(...cells.map(r => r.getBoundingClientRect().top))
// 2. HTML footer overlaps (counters, ribbons): compare the rectangles of the status-strip
//    `ul > li` elements below the sentence card; ignore a label inside its own parent.
//    Also flag a side-panel column that scrolls: any `.overflow-y-auto` with a `ul` inside whose
//    scrollHeight exceeds clientHeight by more than ~16 px (a panel is cut off).
```

After any change to shared code, run the audit on at least five other modules at 1280x720 as well.

Then **read** `audit-<w>x<h>-<steps>.png` from the temp directory. The numbers say where to look;
only the picture says whether it is good.
