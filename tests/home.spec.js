import { test, expect } from "./fixtures.js";

test.describe("Home page", () => {
  test("loads with a title, heading, and topics to browse", async ({ page }) => {
    const response = await page.goto("/");
    expect(response.status()).toBe(200);

    await expect(page).toHaveTitle(/Child Welfare Playbook/);
    await expect(page.locator(".page-banner h2")).toBeVisible();

    const topicLinks = page.locator("a.topic-card[href^='/topics/']");
    expect(await topicLinks.count()).toBeGreaterThan(5);
  });

  test("links through to a topic page", async ({ page }) => {
    await page.goto("/");

    const firstTopic = page.locator("a.topic-card[href^='/topics/']").first();
    const href = await firstTopic.getAttribute("href");
    await firstTopic.click();

    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.locator(".page-banner h2")).toBeVisible();
  });
});
