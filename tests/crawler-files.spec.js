import fs from "node:fs";
import { test, expect } from "./fixtures.js";

// GitHub Pages serves the site at childwelfareplaybook.com and forwards
// www.childwelfareplaybook.com there, so crawlers should get the bare address.
const siteOrigin = "https://childwelfareplaybook.com";

test("robots.txt is published and points crawlers at the sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.status()).toBe(200);

  const lines = (await response.text()).split("\n").map((line) => line.trim());
  expect(lines).toContain("Disallow: /admin/");
  expect(lines).toContain(`Sitemap: ${siteOrigin}/sitemap.xml`);
});

test("the sitemap lists only pages that exist, at the site's own address", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.status()).toBe(200);

  const urls = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  expect(urls.length).toBeGreaterThan(200);

  expect(urls.filter((url) => !url.startsWith(`${siteOrigin}/`))).toEqual([]);

  const paths = urls.map((url) => url.slice(siteOrigin.length));
  expect(paths.filter((path) => path.startsWith("/admin/"))).toEqual([]);
  expect(paths.filter((path) => !fs.existsSync(`_site${path}index.html`))).toEqual([]);
});
