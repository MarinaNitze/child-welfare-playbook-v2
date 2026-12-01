import fs from "node:fs";
import { test, expect } from "./fixtures.js";

// Old addresses forward to a page's current address. GitHub Pages can't
// redirect on the server, so each old address is a small forwarding page
// (see redirect-pages.njk).

test("an old address forwards to the page's current address", async ({ page }) => {
  await page.goto("/dashboards/adam-walsh/");

  await expect(page).toHaveURL(/\/dashboards\/abuse-neglect-checks\/$/);
  await expect(page.locator(".page-banner h2")).toBeVisible();
});

test("an old address without a trailing slash also forwards", async ({ page }) => {
  await page.goto("/dashboards/adam-walsh");

  await expect(page).toHaveURL(/\/dashboards\/abuse-neglect-checks\/$/);
});

test("forwarding keeps the rest of the address", async ({ page }) => {
  await page.goto("/dashboards/adam-walsh/?from=newsletter#top");

  await expect(page).toHaveURL(/\/dashboards\/abuse-neglect-checks\/\?from=newsletter#top$/);
});

test("every old address Netlify redirected has a forwarding page", () => {
  const lines = fs.readFileSync("_site/_redirects", "utf8").split("\n").filter((line) => line.trim());
  const missing = [];
  const seen = new Set();

  for (const line of lines) {
    const [source, target] = line.trim().split(/\s+/);
    const from = source.replace(/^https?:\/\/[^/]+/i, "").replace(/\/+$/, "");
    const to = target.replace(/\/+$/, "");

    // An address that redirects to itself needs no forwarding page
    if (from === to) continue;
    // One meeting lists a mangled address ("/https:/..."), which can't be a page
    if (from.includes(":")) continue;
    // When two pages claim the same old address, the first one listed wins
    if (seen.has(from)) continue;
    seen.add(from);

    const file = `_site${from}/index.html`;
    if (!fs.existsSync(file) || !fs.readFileSync(file, "utf8").includes(`url=${target}"`)) {
      missing.push(`${from} -> ${target}`);
    }
  }

  expect(missing).toEqual([]);
});
