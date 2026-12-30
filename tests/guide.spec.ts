import { test, expect } from "@playwright/test";
for (const width of [320, 390, 1280]) {
  test("replay examples at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 1280 ? 768 : 900 });
    await page.goto("/?review");
    const pick = (name: string) =>
      page.getByRole("button", { name, exact: true }).click();
    const check = async (text: string, n: number) => {
      await expect(page.locator(".feedback")).toContainText(text);
      await expect(page.locator("li")).toHaveCount(n);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    };
    await check("different records", 2);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: info.outputPath("review.png"),
      fullPage: true,
    });
    await pick("Change the CIN");
    await check("former name match", 1);
    await pick("Only part of the name");
    await check("could not be confirmed", 1);
    await pick("Former names");
    await check("2 current and 2 former", 5);
    await pick("West Bengal");
    await check("one current registration", 1);
    await pick("One wrong digit");
    await check("No exact number", 1);
    await expect(page.locator(".change mark")).toHaveText(["6", "5"]);
    await page.getByText("Open in search").click();
    await expect(page.locator(".change mark")).toHaveText(["6", "5"]);
    await page.screenshot({ path: info.outputPath("digit.png") });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.goBack();
    await pick("Last digit 5");
    await check("One registration", 1);
    await pick("Legal name");
    await check("different records", 6);
    await pick("With India");
    await check("registered name match", 1);
    await pick("Same name");
    await check("5 registrations", 6);
    await pick("Telangana · Active");
    await check("Both companies", 2);
    await page.getByText("Open in search").click();
    await expect(page.locator(".pair article")).toHaveCount(2);
    await expect(page.locator(".pair")).toContainText("Harbourly Trading");
    await expect(page.locator(".pair")).toContainText("Harbourly Electricals");
    await page.getByRole("textbox").fill("arbitrary private search");
    expect(page.url()).not.toContain("private");
  });
}
test("saving just one identity must not suppress the warning", async ({
  page,
}) => {
  await page.goto("/?case=conflict");
  await page.locator(".name").first().click();
  await page.getByText("Save company").click();
  await page.keyboard.press("Escape");
  await page.getByText("Saved (1)").click();
  await page
    .getByRole("textbox")
    .fill("Harbourly Trading Pvt Ltd (CIN: U16488 TG 1997 PTC 100685)");
  await expect(page.locator(".warn")).toContainText("different records");
  await expect(page.locator("article")).toHaveCount(1);
  await page.getByText("Search all companies").click();
  await expect(page.locator("article")).toHaveCount(2);
});
