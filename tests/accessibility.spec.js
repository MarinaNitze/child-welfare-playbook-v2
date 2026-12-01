import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures.js";

// Automated accessibility scan (WCAG 2.1 A and AA) of every page in the built
// site. Every page is scanned, not one per page type, because most problems
// come from content (for example, a link with no text) and not from templates.
//
// Automated scans catch only some accessibility problems, such as missing
// labels and low color contrast. They don't replace testing by people.

const siteDir = "_site";
const skippedFolders = ["admin", "pagefind", "_macros"];

const findPages = (folder) =>
  fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      return folder === siteDir && skippedFolders.includes(entry.name) ? [] : findPages(entryPath);
    }
    if (!entry.name.endsWith(".html")) return [];
    // Forwarding pages for old addresses send the browser on immediately,
    // so there is nothing to scan (tests/redirects.spec.js covers them)
    if (fs.readFileSync(entryPath, "utf8").includes('http-equiv="refresh"')) return [];
    return [`/${path.relative(siteDir, entryPath).split(path.sep).join("/").replace(/index\.html$/, "")}`];
  });

const pages = fs.existsSync(siteDir) ? findPages(siteDir).sort() : [];

const scan = async (page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  return violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    problem: violation.help,
    elements: violation.nodes.map((node) => node.html),
  }));
};

test("the built site has pages to scan", () => {
  expect(pages.length, 'Run "npm run build" before running tests').toBeGreaterThan(0);
});

for (const url of pages) {
  test(`${url} has no automatically detectable accessibility problems`, async ({ page }) => {
    await page.goto(url);
    expect(await scan(page)).toEqual([]);
  });
}

test("search results have no automatically detectable accessibility problems", async ({ page }) => {
  await page.goto("/search/?q=kin");
  await expect(page.locator("#search-results .search-result:not([data-skeleton])").first()).toBeVisible();
  expect(await scan(page)).toEqual([]);
});
