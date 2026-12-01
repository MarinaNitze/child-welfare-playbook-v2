import { parse } from "csv-parse/sync";
import fs from "fs";
import path from "path";
import yaml from "js-yaml";
import markdownIt from "markdown-it";
import markdownLibrary from "./markdown.js";
import svgSprite from "eleventy-plugin-svg-sprite";
import eleventyAutoCacheBuster from "eleventy-auto-cache-buster";
import dateFilters from './filters/dateFilters.js'
import CleanCSS from "clean-css";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import removeMarkdown from "remove-markdown";


// Alphabetically sort lists and collections
const alphaSort = (a, b) => {
  if (a.data.title < b.data.title) {
    return -1;
  } else if (a.data.title > b.data.title) {
    return 1;
  } else {
    return 0;
  }
};


export default async function(eleventyConfig) {
  eleventyConfig.addPlugin(eleventyAutoCacheBuster);

  eleventyConfig.addNunjucksFilter("cssmin", code => {
    return new CleanCSS({}).minify(code).styles;
  });

  // Parse CSVs for dashboard data
  eleventyConfig.addDataExtension("csv", (contents) => {
    const records = parse(contents, {
      columns: true,
      skip_empty_lines: true,
    })
    return records
  })

  eleventyConfig.addPassthroughCopy("./favicon.ico");
  eleventyConfig.addPassthroughCopy("./favicon.svg");
  eleventyConfig.addPassthroughCopy("./favicon-180.png");
  eleventyConfig.addPassthroughCopy("./favicon-192.png");
  eleventyConfig.addPassthroughCopy("./favicon-512.png");
  eleventyConfig.addPassthroughCopy("./open-graph.jpg");
  eleventyConfig.addPassthroughCopy("./site.webmanifest");

  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    // output image formats
    formats: ["avif", "webp", "jpeg"],

    // output image widths
    widths: ["auto"],

    // optional, attributes assigned on <img> nodes override these values
    htmlOptions: {
      imgAttributes: {
        loading: "lazy",
        decoding: "async",
      },
      pictureAttributes: {}
    },
  });

  eleventyConfig.addPassthroughCopy("./fonts/");
  eleventyConfig.addPassthroughCopy("./images/");
  eleventyConfig.addPassthroughCopy("./js/");
  eleventyConfig.addPassthroughCopy("./admin/");

  eleventyConfig.addDataExtension("yml", (contents) => yaml.load(contents));

  // Show lists of states that have implemented the measures on a dashboard page

  eleventyConfig.addShortcode("dashboardStateList", function(dashboardData) {

    const pageData = dashboardData.replace(/\.[^/.]+$/, "");
    const dashboards = this.ctx.dashboards;

    if (!dashboards || !dashboards[pageData]) {
      return `<!-- No dashboard data found for ${pageData} -->`;
    }

    const stateData = dashboards[pageData];
    const firstRow = stateData[0];
    let listItems = "";

    for (const headerKey in firstRow) {
      if (headerKey.toLowerCase() === "jurisdiction") continue;

      let stateTally = 0;

      for (const row of stateData) {
        const jurisdiction = row.Jurisdiction || "";

        if (jurisdiction.toLowerCase() !== "intro description") {
          const cellValue = row[headerKey] || "";
          if (cellValue.toLowerCase() === "fully implemented") {
            stateTally++;
          }
        }
      }

      const headerDescription = firstRow[headerKey];
      listItems += ` <li><strong>${ stateTally } states</strong> ${headerDescription}</li>`
    }

    return `<ul class="dashboard-state-list">${listItems}</ul>`;
  });

  const md = markdownIt({
    html: true,
    breaks: false,
    linkify: true,
  }).disable(['code']);

  eleventyConfig.setLibrary('md', markdownLibrary);

  eleventyConfig.addNunjucksFilter("md", (markdownString) =>
    md.render(markdownString),
    );

  // Generate icon sprite
  eleventyConfig.addPlugin(svgSprite, {
    path: "./icons", // relative path to SVG directory
    svgShortcode: "icon",
    outputFilepath: "./_site/admin/icons.svg"
  });

  // Human-readable dates

  Object.keys(dateFilters).forEach(filterName => {
      eleventyConfig.addFilter(filterName, dateFilters[filterName])
  })

  // All strategies sorted alphabetically
  eleventyConfig.addCollection("strategiesAlpha", (collection) =>
    collection.getFilteredByGlob("strategies/*.md").sort(alphaSort)
  );

  // Get list of topics
  const getTopics =  () => {
    const topics = fs.readdirSync("./topics/").filter((file) => {
      const filePath = path.join("./topics/", file);
      return fs.statSync(filePath).isFile();
    });

    topics.forEach((topic, i) => {
      // Remove file extension
      topics[i] = topic.replace(/\.[^/.]+$/, "");
    });

    topics.push("noTopic");

    return topics;
  };

  const topicList = getTopics();

  // Add collections filtered by topic
  for (const topic in topicList) {

    const currentTopic = topicList[topic];

    eleventyConfig.addCollection(`${topicList[topic]}-strategies`, collectionsApi => {

      return collectionsApi.getFilteredByTags('strategy', currentTopic).sort((a, b) => {
        const topicDataA = a.data.topicOrder?.find(item => item.topic === currentTopic);
        const topicDataB = b.data.topicOrder?.find(item => item.topic === currentTopic);

        const orderA = topicDataA ? parseInt(topicDataA.order, 10) : 999;
        const orderB = topicDataB ? parseInt(topicDataB.order, 10) : 999;
        return orderA - orderB;
      });
    });

    eleventyConfig.addCollection(`${topicList[topic]}-stories`, collectionsApi => {
      return collectionsApi.getFilteredByTags('story', `${topicList[topic]}`).sort((a, b) => a.data.order - b.data.order);
    });

    eleventyConfig.addCollection(`${topicList[topic]}-resources`, collectionsApi => {
      return collectionsApi.getFilteredByTags('resource', `${topicList[topic]}`).sort((a, b) => a.data.order - b.data.order);
    });

    eleventyConfig.addCollection(`${topicList[topic]}-dashboards`, collectionsApi => {
      return collectionsApi.getFilteredByTags('dashboard', `${topicList[topic]}`).sort((a, b) => a.data.order - b.data.order);
    });

    eleventyConfig.addCollection(`${topicList[topic]}-meetings`, collectionsApi => {
      return collectionsApi.getFilteredByTags('meeting', `${topicList[topic]}`).sort((a, b) => a.data.order - b.data.order);
    });
  }

  // All stories
  eleventyConfig.addCollection("stories", (collection) =>
    collection.getFilteredByGlob("stories/*.md")
  );

  // All topics
  eleventyConfig.addCollection("topics", (collection) =>
      collection.getFilteredByGlob("topics/*.md").sort((a, b) => a.data.order - b.data.order)
  );

  // All resources
  eleventyConfig.addCollection("resources", (collection) =>
      collection.getFilteredByGlob("resources/*.md")
  );

  // All meetings
  eleventyConfig.addCollection("meetings", (collection) =>
      collection.getFilteredByGlob("meetings/*.md")
  );

  // Old addresses that should forward to a page's current address.
  // Each page lists its old addresses in redirectFrom. Netlify reads them from
  // _redirects (see redirects.njk). GitHub Pages can't redirect on the server,
  // so redirect-pages.njk also builds a small forwarding page at each one.
  eleventyConfig.addCollection("redirects", (collectionsApi) => {
    // Same order as _redirects, so that when two pages claim the same old
    // address, the same one wins here as on Netlify (the first listed)
    const pages = collectionsApi.getAllSorted().filter((item) => item.url);
    const normalize = (urlPath) => urlPath.replace(/\/+$/, "") || "/";
    const taken = new Set(pages.map((item) => normalize(item.url)));
    const redirects = [];

    for (const item of pages) {
      const sources = [].concat(item.data.redirectFrom || []);

      for (const source of sources) {
        if (typeof source !== "string") continue;

        // Old addresses are written either as a path or as a full URL
        const from = normalize(source.trim().replace(/^https?:\/\/[^/]+/i, ""));

        // Skip anything that isn't a plain path, already has a page,
        // or has already been claimed by an earlier redirect
        if (!/^\/[\w\-./~%]+$/.test(from) || taken.has(from)) continue;

        taken.add(from);
        redirects.push({ from, to: item.url });
      }
    }

    return redirects;
  });

  // "Find" filter
  eleventyConfig.addFilter("find", function find(collection = [], title = "") {
    return collection.find(item => item.data.title === title);
  });

  // Resources featured on homepage

  eleventyConfig.addCollection("homeResources", (collection) =>
    collection.getFilteredByTags("homepage", "resource")
  );


  // Borrowed from https://www.williamkillerud.com/blog/blog-post-excerpts-in-11ty/
  // to generate automatic meta descriptions for some page types

  eleventyConfig.setFrontMatterParsingOptions({
    excerpt: (file) => {
      // I use https://www.npmjs.com/package/remove-markdown here,
      // but you can bring your own de-markdownifier.
      const plaintext = removeMarkdown(file.content).trim();

      // End the description at a period (inclusive) or newline (not)
      // somewhere around the approximate length.
      const approximateLength = 170;
      let dot = plaintext.indexOf(".", approximateLength) + 1;
      let newline = plaintext.indexOf("\n", approximateLength);

      // Avoid substringing to the empty string
      if (dot === -1) dot = plaintext.length;
      if (newline === -1) newline = plaintext.length;

      file.excerpt = plaintext.substring(0, Math.min(dot, newline));
    },
  });
}