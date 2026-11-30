// Checks every page in the built site (_site) for broken internal links,
// images, scripts, and stylesheets. External links are not checked, because
// other sites being slow or blocking automated requests would fail the build.
//
// Usage: npm run build && npm run test:links

import fs from "node:fs";
import path from "node:path";
import { LinkChecker } from "linkinator";

const siteDir = "_site";

if (!fs.existsSync(path.join(siteDir, "index.html"))) {
  console.error(`No built site found in ${siteDir}/. Run "npm run build" first.`);
  process.exit(1);
}

// Netlify serves the redirects listed in _redirects, so a link to a redirect
// source works on the live site even though no file exists for it here.
const normalize = (urlPath) => urlPath.replace(/\/+$/, "") || "/";
const redirectSources = new Set();
const redirectsFile = path.join(siteDir, "_redirects");

if (fs.existsSync(redirectsFile)) {
  for (const line of fs.readFileSync(redirectsFile, "utf8").split("\n")) {
    const [sources] = line.trim().split(/\s+/);
    if (!sources) continue;
    for (const source of sources.split(",")) {
      if (source.startsWith("/")) redirectSources.add(normalize(source));
    }
  }
}

// Show a link the way it appears on the site, e.g. "/about/"
const sitePath = (link = "") => {
  const withoutOrigin = link.replace(/^https?:\/\/[^/]+/, "").replace(/\?v=[0-9a-f]+$/, "");
  return `/${withoutOrigin.replace(/^\//, "").replace(/index\.html$/, "")}`;
};

const checker = new LinkChecker();
const broken = [];
let checked = 0;

checker.on("link", (link) => {
  if (link.state === "SKIPPED") return;
  checked += 1;
  if (link.state === "BROKEN") broken.push(link);
});

await checker.check({
  path: "**/*.html",
  serverRoot: siteDir,
  linksToSkip: async (link) => {
    const url = new URL(link);
    const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
    if (!isLocal) return true;
    return redirectSources.has(normalize(decodeURIComponent(url.pathname)));
  },
});

if (broken.length > 0) {
  const byPage = new Map();
  for (const link of broken) {
    const page = sitePath(link.parent);
    if (!byPage.has(page)) byPage.set(page, []);
    byPage.get(page).push(sitePath(link.url));
  }

  console.error(`Found ${broken.length} broken internal link(s):\n`);
  for (const [page, links] of byPage) {
    console.error(`On ${page}`);
    for (const link of links) console.error(`  -> ${link}`);
  }
  process.exit(1);
}

console.log(`Checked ${checked} internal links. None are broken.`);
