import { test, expect } from "./fixtures.js";

const dashboards = [
  "/dashboards/abuse-neglect-checks/",
  "/dashboards/definitions-of-relative-in-kin-licensing/",
];

for (const url of dashboards) {
  test(`dashboard ${url} shows a card for each jurisdiction`, async ({ page }) => {
    await page.goto(url);

    const cards = page.locator(".dashboard-card");
    const cardCount = await cards.count();
    expect(cardCount).toBeGreaterThanOrEqual(10);

    // The "Intro description" row in the spreadsheet holds column
    // descriptions and should never appear as a jurisdiction
    await expect(page.locator(".dashboard-card h3", { hasText: /intro description/i })).toHaveCount(0);

    for (const card of await cards.all()) {
      await expect(card.locator("h3")).not.toBeEmpty();
      expect(await card.locator("li[data-checked]").count()).toBeGreaterThan(0);
      await expect(card.locator(".dashboard-status")).toHaveText(
        /^(None implemented|Partially implemented|All implemented)$/
      );
    }
  });
}

test("the abuse and neglect checks dashboard summarizes how many states use each practice", async ({ page }) => {
  await page.goto("/dashboards/abuse-neglect-checks/");

  const summaryItems = page.locator(".dashboard-state-list li");
  expect(await summaryItems.count()).toBeGreaterThan(0);

  for (const item of await summaryItems.all()) {
    await expect(item).toHaveText(/^\d+ states \S+/);
  }
});
