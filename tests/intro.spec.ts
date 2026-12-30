import { test, expect, type Page } from "@playwright/test";

async function expectDirectSearch(page: Page) {
  // Check immediately, so an assertion can't pass by waiting out the intro.
  const opening = await page
    .locator("header")
    .evaluate((element) => element.classList.contains("opening"));
  expect(opening).toBe(false);
  await expect(page.getByRole("textbox")).toBeVisible();
}

for (const width of [320, 1366]) {
  test(
    "logo opens at the centre and lands in the header at " + width,
    async ({ page }) => {
      const height = 768;
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      // Sample the real CSS timeline without relying on wall-clock sleeps.
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const style = document.createElement("style");
          style.textContent = "* { animation-play-state: paused !important }";
          document.head.append(style);
        });
      });
      await page.goto("/");
      await expect(page.locator("header")).toHaveClass("opening");
      await page.evaluate(() => document.fonts.ready);
      const sample = (ms: number) =>
        page.evaluate((time) => {
          for (const animation of document.getAnimations())
            animation.currentTime = time;
          const rect = (selector: string) =>
            document.querySelector(selector)!.getBoundingClientRect();
          const icon = rect(".brand img");
          const brand = rect(".brand");
          return {
            centre: brand.x + brand.width / 2,
            iconX: icon.x + icon.width / 2,
            iconY: icon.y + icon.height / 2,
            size: icon.width,
            wordOffset: rect(".wordmark span").right - rect(".wordmark").left,
            width: document.documentElement.scrollWidth,
          };
        }, ms);

      const start = await sample(420);
      expect(start.width).toBe(width);
      expect(start.iconX).toBeCloseTo(width / 2, 0);
      expect(start.iconY).toBeCloseTo(height / 2, 0);
      expect(start.wordOffset).toBeLessThan(0);
      const expanded = await sample(1200);
      expect(expanded.centre).toBeCloseTo(width / 2, 0);
      expect(expanded.iconY).toBeCloseTo(height / 2, 0);
      expect(expanded.iconX).toBeLessThan(start.iconX);
      expect(expanded.wordOffset).toBeGreaterThan(100);
      // The word is fully revealed for a whole second before either part moves.
      expect(await sample(1700)).toEqual(expanded);
      expect(await sample(2200)).toEqual(expanded);

      const moving = await sample(2600);
      expect(moving.iconY).toBeLessThan(expanded.iconY);
      expect(moving.size).toBeLessThan(expanded.size);
      const docked = await sample(3150);
      expect(moving.iconY).toBeGreaterThan(docked.iconY);
      expect(docked.iconY).toBeLessThan(40);
      expect(docked.size).toBeLessThan(start.size / 2);
      await page.evaluate(() =>
        document.getAnimations().forEach((a) => a.finish()),
      );
      await expect(page.locator("header")).not.toHaveClass("opening");
      expect((await sample(0)).iconX).toBeCloseTo(docked.iconX, 0);
      await expect(page.getByRole("textbox")).toBeVisible();
    },
  );
}

test("reduced motion opens the directory immediately", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expectDirectSearch(page);
});

test("each new tab plays the intro once, even if refreshed mid-intro", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("header")).toHaveClass("opening");
  await page.reload({ waitUntil: "domcontentloaded" });
  await expectDirectSearch(page);

  const tab = await context.newPage();
  await tab.emulateMedia({ reducedMotion: "no-preference" });
  await tab.goto("/", { waitUntil: "domcontentloaded" });
  await expect(tab.locator("header")).toHaveClass("opening");
  await tab.reload({ waitUntil: "domcontentloaded" });
  await expectDirectSearch(tab);
});

test("opening the search link in a new tab from examples plays the intro", async ({
  page,
  context,
}) => {
  await page.goto("/?review");
  const newTab = context.waitForEvent("page");
  await page.getByRole("link", { name: "Company search" }).click({
    modifiers: ["ControlOrMeta"],
  });
  const tab = await newTab;
  await expect(tab.locator("header")).toHaveClass("opening");
  await tab.reload({ waitUntil: "domcontentloaded" });
  await expectDirectSearch(tab);
});

test("a new window with copied session storage still gets an intro", async ({
  page,
}) => {
  await page.goto("/?review");
  const popup = page.waitForEvent("popup");
  await page.evaluate(() => {
    window.open("./", "_blank");
  });
  const tab = await popup;
  await expect(tab.locator("header")).toHaveClass("opening");
  await tab.reload({ waitUntil: "domcontentloaded" });
  await expectDirectSearch(tab);
});

test("opening examples first leads directly to search", async ({ page }) => {
  await page.goto("/?review");
  await page.getByRole("link", { name: "Company search" }).click();
  await expectDirectSearch(page);
});

test("blocked browser storage keeps search accessible", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new DOMException("Storage disabled", "SecurityError");
      },
    });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expectDirectSearch(page);
});

test("the search shortcut skips the opening", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("header")).toHaveClass("opening");
  await page.keyboard.press("/");
  await expect(page.getByRole("textbox")).toBeFocused();
});
