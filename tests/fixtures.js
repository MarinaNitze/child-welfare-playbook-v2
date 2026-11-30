import { test as base, expect } from "@playwright/test";

// Shared setup for every test:
// - Block requests to other websites (analytics, video embeds) so tests
//   don't depend on anything outside this repo.
// - Fail the test if a page throws a JavaScript error.

export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await page.route(
      (url) => url.origin !== new URL(baseURL).origin,
      (route) => route.abort()
    );

    await use(page);

    expect(pageErrors, "JavaScript errors on the page").toEqual([]);
  },
});

export { expect };
