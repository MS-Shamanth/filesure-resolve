import { test, expect } from "@playwright/test";
for (const width of [1366, 360, 768, 320]) {
  test("directory at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 1366 ? 768 : 850 });
    const fits = async () =>
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    await page.goto("/");
    await expect(page.getByText("600", { exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath("home.png") });
    await fits();
    await page.keyboard.press("/");
    const input = page.getByRole("textbox");
    await expect(input).toBeFocused();
    await page
      .getByRole("button", { name: "Misspelling", exact: true })
      .click();
    await expect(input).toHaveValue("Manthna Logistcs Pvt Ltd");
    await expect(page.getByText(/5 companies share/)).toBeVisible();
    await page.getByLabel("All states").selectOption("Telangana");
    await page.getByLabel("All statuses").selectOption("Active");
    await expect(page.getByText("2000 company")).toBeVisible();
    await fits();
    await page.screenshot({
      path: info.outputPath("compare.png"),
      fullPage: true,
    });
    await page.getByLabel("Copy number U16488TG1997PTC100685").click();
    await expect(page.getByText("Copied")).toBeVisible();
    await input.fill("Everline Foods");
    await expect(
      page.getByText("One match in West Bengal · Active"),
    ).toBeVisible();
    await page.getByText("Clear filters").click();
    await expect(input).toHaveValue("Everline Foods");
    await expect(
      page.getByText("Formerly Everline Foods Pvt Ltd"),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Quillon Agro India Private Limited" })
      .click();
    await page.getByText("Save company").click();
    await page.keyboard.press("Escape");
    await page.reload();
    await page.getByText("Saved (1)").click();
    await expect(page.locator("article")).toHaveCount(1);
    await page.getByLabel("All states").selectOption("Delhi");
    await page.getByText("Clear filters").click();
    await expect(page.locator("article")).toHaveCount(1);
    await page.getByText("Search tips").click();
    await page.getByText(/Harbourly Trading Pvt Ltd U/).click();
    await expect(page.getByText(/point to different records/)).toBeVisible();
    await expect(page.locator("article")).toHaveCount(2);
    await fits();
    await expect(page.locator(".warn")).toContainText("157129");
    await expect(
      page.locator("article").first().locator(".old mark"),
    ).toHaveCount(0);
    await page.screenshot({ path: info.outputPath("conflict.png") });
    await input.fill("z".repeat(2000));
    await expect(page.getByText(/too long/)).toBeVisible();
    await fits();
    await page.screenshot({ path: info.outputPath("limit.png") });
    await page.getByText("Select all text").click();
    await page.keyboard.type("nonexistent");
    await expect(page.getByText("No companies found")).toBeVisible();
    await input.press("Escape");
    await page.getByLabel("Next page").click();
    await expect(page.getByText("2 of 50")).toBeVisible();
  });
}
