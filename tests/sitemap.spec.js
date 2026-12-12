import fs from "node:fs";
import { test, expect } from "./fixtures.js";

// The site lives at the address without "www". Search engines should be
// pointed there, and only at real pages.
const site = "https://childwelfareplaybook.com";

test.describe("Files for search engines", () => {
  test("robots.txt is published, keeps crawlers out of the CMS, and names the sitemap", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.ok()).toBe(true);
    const text = await response.text();
    expect(text).toMatch(/^Disallow: \/admin\/$/m);
    expect(text).toMatch(new RegExp(`^Sitemap: ${site}/sitemap\\.xml$`, "m"));
  });

  test("the sitemap lists only real pages at the site's own address", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.ok()).toBe(true);
    const addresses = [...(await response.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(addresses.length).toBeGreaterThan(200);

    const problems = addresses.filter((address) => {
      if (!address.startsWith(`${site}/`)) return true;
      const path = address.slice(site.length);
      if (path.startsWith("/admin/")) return true;
      return !fs.existsSync(`_site${path}index.html`);
    });
    expect(problems).toEqual([]);
  });
});
