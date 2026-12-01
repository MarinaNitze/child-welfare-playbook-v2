import { test, expect } from "./fixtures.js";

const dashboards = [
  "/dashboards/abuse-neglect-checks/",
  "/dashboards/definitions-of-relative-in-kin-licensing/",
  "/dashboards/who-qualifies-for-prevention-services/",
  "/dashboards/background-checks-for-kin-caregivers/",
  "/dashboards/supporting-kin-from-day-one/",
  "/dashboards/extra-steps-in-kin-specific-licensing/",
  "/dashboards/who-can-be-licensed-as-a-kin-caregiver/",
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

test("the dashboards index page links to every dashboard", async ({ page }) => {
  await page.goto("/dashboards/");

  const links = page.locator(".dashboard-index a");
  await expect(links).toHaveCount(dashboards.length);

  for (const url of dashboards) {
    await expect(page.locator(`.dashboard-index a[href="${url}"]`)).toHaveCount(1);
  }

  await links.first().click();
  await expect(page.locator(".dashboard-card").first()).toBeVisible();
});

test("the header shows Dashboards between About and Search", async ({ page }) => {
  await page.goto("/");

  const texts = await page.locator("#mobile-menu a").allInnerTexts();
  const labels = texts.map((text) => text.trim().toLowerCase());
  const position = labels.indexOf("dashboards");

  expect(labels[position - 1]).toBe("about");
  expect(labels[position + 1]).toBe("search");
});
