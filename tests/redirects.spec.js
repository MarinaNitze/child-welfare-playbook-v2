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

test("every forwarding page points at a page that exists", () => {
  const findForwardingPages = (folder) =>
    fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
      const entryPath = `${folder}/${entry.name}`;
      if (entry.isDirectory()) return findForwardingPages(entryPath);
      if (entry.name !== "index.html") return [];
      const target = fs.readFileSync(entryPath, "utf8").match(/http-equiv="refresh" content="0; url=([^"]+)"/);
      return target ? [{ from: entryPath, to: target[1] }] : [];
    });

  const forwardingPages = findForwardingPages("_site");
  expect(forwardingPages.length).toBeGreaterThan(50);

  const broken = forwardingPages.filter(({ to }) => !fs.existsSync(`_site${to}index.html`));
  expect(broken).toEqual([]);
});
