import { test, expect } from "./fixtures.js";

test.describe("Navigation", () => {
  test("header links go to the About, Dashboards and Search pages, and the logo goes home", async ({ page }) => {
    await page.goto("/");
    const nav = page.locator("header.nav");

    await nav.getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL(/\/about\/$/);

    await nav.getByRole("link", { name: "Dashboards" }).click();
    await expect(page).toHaveURL(/\/dashboards\/$/);

    await nav.getByRole("link", { name: "Search" }).click();
    await expect(page).toHaveURL(/\/search\/$/);

    await nav.getByRole("link", { name: "Child Welfare Playbook" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("#browse-topics")).toBeAttached();
  });

  test("the menu button opens and closes the menu on small screens", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await page.goto("/");

    const menuButton = page.locator("#nav-button");
    const aboutLink = page.locator("#mobile-menu").getByRole("link", { name: "About" });

    await expect(menuButton).toBeVisible();
    await expect(aboutLink).toBeHidden();

    await menuButton.click();
    await expect(aboutLink).toBeVisible();

    await menuButton.click();
    await expect(aboutLink).toBeHidden();
  });

  test("an unknown address shows the Not Found page", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist/");

    expect(response.status()).toBe(404);
    await expect(page.getByRole("heading", { name: /couldn.t find this page/i })).toBeVisible();
  });
});
