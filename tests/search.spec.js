import { test, expect } from "./fixtures.js";

const results = (page) => page.locator("#search-results .search-result:not([data-skeleton])");

test.describe("Search", () => {
  test("clicking Search shows results that link to pages on the site", async ({ page }) => {
    await page.goto("/search/");

    await page.locator("#search-input").fill("kin");
    await page.locator("#search-button").click();

    await expect(results(page).first()).toBeVisible();
    await expect(page.locator("#search-result-count")).toHaveText(/^\d+ results?$/);
    await expect(page).toHaveURL(/\/search\/\?q=kin$/);

    const firstLink = results(page).first().locator("a");
    await expect(firstLink.locator("h3")).not.toBeEmpty();
    await firstLink.click();
    await expect(page).not.toHaveURL(/\/search\//);
    await expect(page.locator(".page-banner h2")).toBeVisible();
  });

  test("pressing Enter runs the search", async ({ page }) => {
    await page.goto("/search/");
    await page.waitForLoadState("networkidle");

    await page.locator("#search-input").fill("licensing");
    await page.locator("#search-input").press("Enter");

    await expect(results(page).first()).toBeVisible();
    await expect(page).toHaveURL(/\/search\/\?q=licensing$/);
  });

  test("a query in the page address runs on load", async ({ page }) => {
    await page.goto("/search/?q=background+checks");

    await expect(page.locator("#search-input")).toHaveValue("background checks");
    await expect(results(page).first()).toBeVisible();
  });

  test("a query with no matches says so", async ({ page }) => {
    await page.goto("/search/?q=zzzxqvnotaword");

    await expect(page.locator("#search-results-status-template")).toContainText("No results");
    await expect(results(page)).toHaveCount(0);
  });

  test("filtering by type narrows the results", async ({ page }) => {
    await page.goto("/search/?q=kin");
    await expect(results(page).first()).toBeVisible();

    const countText = page.locator("#search-result-count");
    const allCount = parseInt(await countText.textContent(), 10);

    // The checkbox itself is visually hidden, so click its label as a person would
    await page.locator("label[for='type-stories']").click();
    await expect(page.locator("#type-stories")).toBeChecked();

    await expect(countText).toHaveText(/^\d+ results? match(es)? your filter$/);
    const filteredCount = parseInt(await countText.textContent(), 10);
    expect(filteredCount).toBeGreaterThan(0);
    expect(filteredCount).toBeLessThan(allCount);

    await expect(page).toHaveURL(/type=Story/);
    await expect(page.locator("[data-indicator='type']")).toContainText("Story");
  });

  test("Load more shows additional results", async ({ page }) => {
    await page.goto("/search/?q=kin");
    await expect(results(page)).toHaveCount(8);

    await page.locator("#load-more-button").click();
    await expect(results(page)).toHaveCount(16);
  });
});

test.describe("Search and DuckDuckGo", () => {
  // The search form falls back to a DuckDuckGo site search when the site's own
  // search can't run. These tests make sure that only happens when it should.

  const trackDuckDuckGo = async (page) => {
    const requests = [];
    await page.route("https://duckduckgo.com/**", (route) => {
      requests.push(route.request().url());
      return route.fulfill({ contentType: "text/html", body: "<title>DuckDuckGo stand-in</title>" });
    });
    return requests;
  };

  test("searching before the search index has loaded stays on the site", async ({ page }) => {
    const duckDuckGoRequests = await trackDuckDuckGo(page);

    // Simulate a slow connection: hold back the search library for 2 seconds
    await page.route("**/pagefind/pagefind.js", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await route.continue();
    });

    await page.goto("/search/", { waitUntil: "commit" });
    await page.locator("#search-input").fill("kin");
    await page.locator("#search-input").press("Enter");

    await expect(results(page).first()).toBeVisible();
    await expect(page).toHaveURL(/\/search\/\?q=kin$/);
    await expect(page.locator("#search-input")).toHaveValue("kin");
    expect(duckDuckGoRequests).toEqual([]);
  });

  test("searching falls back to DuckDuckGo if the search index fails to load", async ({ page }) => {
    const duckDuckGoRequests = await trackDuckDuckGo(page);
    await page.route("**/pagefind/pagefind.js", (route) => route.abort());

    await page.goto("/search/");
    await page.waitForLoadState("networkidle");
    await page.locator("#search-input").fill("kin");
    await page.locator("#search-input").press("Enter");

    await expect(page).toHaveTitle("DuckDuckGo stand-in");
    expect(duckDuckGoRequests).toHaveLength(1);

    const fallbackUrl = new URL(duckDuckGoRequests[0]);
    expect(fallbackUrl.searchParams.get("q")).toBe("kin");
    expect(fallbackUrl.searchParams.get("sites")).toBe("childwelfareplaybook.com");
  });
});
