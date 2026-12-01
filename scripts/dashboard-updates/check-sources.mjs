// Finds which dashboard sources have changed since the last monthly check.
//
//   node scripts/dashboard-updates/check-sources.mjs <folder>          compare only
//   node scripts/dashboard-updates/check-sources.mjs <folder> --save   compare, then save new fingerprints
//
// <folder> is one of the folders next to this file, e.g. "abuse-neglect-checks".
// It reads <folder>/sources.json, downloads every address, and compares a
// fingerprint of each one with <folder>/source-hashes.json.
//
// Web pages are fingerprinted by their visible text, so layout or script
// changes don't count. PDFs and other files are fingerprinted byte for byte.
// Pages whose text differs between two downloads a moment apart (clocks,
// session tokens) are marked "volatile" and ignored when comparing.
//
// It only reads public pages with curl. It never logs in or submits anything.

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const folder = process.argv[2];
const save = process.argv.includes("--save");
if (!folder || !fs.existsSync(path.join(here, folder, "sources.json"))) {
  console.error("Usage: node check-sources.mjs <folder> [--save]");
  process.exit(1);
}

const sourcesFile = path.join(here, folder, "sources.json");
const hashesFile = path.join(here, folder, "source-hashes.json");
const sources = JSON.parse(fs.readFileSync(sourcesFile, "utf8"));
const previous = fs.existsSync(hashesFile) ? JSON.parse(fs.readFileSync(hashesFile, "utf8")) : {};
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "check-sources-"));
const userAgent =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

const visibleText = (html) =>
  html
    .replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

let counter = 0;
const download = (url) =>
  new Promise((resolve) => {
    const file = path.join(tmpDir, String(counter++));
    const args = ["-sS", "-L", "-m", "45", "--retry", "1", "-A", userAgent, "-o", file,
      "-w", "%{http_code} %{content_type}", url];
    execFile("curl", args, { maxBuffer: 1 << 20 }, (error, stdout) => {
      const [code, ...rest] = String(stdout || "").trim().split(" ");
      const type = rest.join(" ").toLowerCase();
      let result = { ok: false, status: error && !code ? "no response" : `HTTP ${code || "?"}` };
      try {
        if (code === "200" && fs.existsSync(file) && fs.statSync(file).size > 0) {
          const bytes = fs.readFileSync(file);
          const isPage = /html|text\/plain|xml/.test(type) || /^\s*<(!doctype|html)/i.test(bytes.subarray(0, 200).toString());
          const content = isPage ? visibleText(bytes.toString("utf8")) : bytes;
          // A page with almost no text is a block page or an empty shell, not a source
          if (isPage && content.length < 200) result = { ok: false, status: "page had no readable text" };
          else result = { ok: true, kind: isPage ? "page" : "file", hash: createHash("sha256").update(content).digest("hex") };
        }
      } catch (readError) {
        result = { ok: false, status: String(readError.message) };
      }
      fs.rm(file, { force: true }, () => resolve(result));
    });
  });

const inParallel = async (items, limit, worker) => {
  const results = new Map();
  let next = 0;
  await Promise.all(
    Array.from({ length: limit }, async () => {
      while (next < items.length) {
        const item = items[next++];
        results.set(item, await worker(item));
      }
    })
  );
  return results;
};

const urls = [...new Set(sources.flatMap((source) => source.urls))];
const first = await inParallel(urls, 8, download);

// When saving, download pages a second time to spot ones that never repeat
const second = save
  ? await inParallel(urls.filter((url) => first.get(url).ok && first.get(url).kind === "page"), 8, download)
  : new Map();

const today = new Date().toISOString().slice(0, 10);
const next = {};
const urlStatus = {};
for (const url of urls) {
  const now = first.get(url);
  const before = previous[url];
  if (!now.ok) {
    urlStatus[url] = "unreachable";
    next[url] = { ...(before || {}), lastProblem: now.status, lastTried: today };
    continue;
  }
  const again = second.get(url);
  const volatile = save ? Boolean(again && (!again.ok || again.hash !== now.hash)) : Boolean(before && before.volatile);
  if (!before || !before.hash) urlStatus[url] = "new";
  else if (before.volatile || volatile) urlStatus[url] = "volatile";
  else urlStatus[url] = before.hash === now.hash ? "unchanged" : "changed";
  next[url] = { hash: now.hash, kind: now.kind, checked: today, ...(volatile ? { volatile: true } : {}) };
}

const report = { folder, checked: today, changed: [], unchanged: [], couldNotCheck: [], details: {} };
for (const source of sources) {
  const statuses = source.urls.map((url) => [url, urlStatus[url]]);
  const changed = statuses.filter(([, status]) => status === "changed" || status === "new");
  const comparable = statuses.filter(([, status]) => status === "unchanged" || status === "changed" || status === "new");
  if (changed.length) {
    report.changed.push(source.jurisdiction);
    report.details[source.jurisdiction] = changed.map(([url, status]) => `${status}: ${url}`);
  } else if (comparable.length) {
    report.unchanged.push(source.jurisdiction);
  } else {
    // Every address was unreachable or volatile, so there is nothing to compare
    report.couldNotCheck.push(source.jurisdiction);
    report.details[source.jurisdiction] = statuses.map(([url, status]) => `${status}: ${url}`);
  }
}
report.counts = Object.values(urlStatus).reduce((all, status) => ({ ...all, [status]: (all[status] || 0) + 1 }), {});

if (save) {
  const ordered = Object.fromEntries(Object.keys(next).sort().map((url) => [url, next[url]]));
  fs.writeFileSync(hashesFile, JSON.stringify(ordered, null, 1) + "\n");
}
fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(JSON.stringify(report, null, 2));
