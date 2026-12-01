# Child Welfare Playbook

This repository contains a redesigned version of childwelfareplaybook.com. The redesigned version launched in September 2025.

Below, we'll refer to the site (or the Child Welfare Playbook as a whole) as "CWP."

## Bootstrapping

1. Clone this repo
2. `cd` to the base directory
3. `npm i && npm start`

## Testing

GitHub runs these checks on every pull request and every push to `main` (see `.github/workflows/ci.yml`):

1. **Build**: the site builds without errors.
2. **Links**: no page has a broken internal link, image, script, or stylesheet. External links aren't checked.
3. **Browser tests**: the home page, navigation, search, and dashboards work in a real browser.
4. **Accessibility**: an automated WCAG 2.1 AA scan of every page.

To run them locally:

1. `npm run build`
2. `npm run test:links`
3. `npx playwright install chromium` (first time only)
4. `npm test`

The browser tests live in `/tests/` and use [Playwright](https://playwright.dev/). The accessibility scan uses [axe](https://github.com/dequelabs/axe-core).

## Publishing

Every push to `main` runs the checks above. If they pass, and GitHub Pages is switched on for the repository (Settings > Pages > Source: GitHub Actions), the same workflow publishes the built site to GitHub Pages. A change that fails a check is not published.

GitHub Pages can't redirect on the server. Each old address listed in a page's `redirectFrom` gets a small forwarding page instead, built by `redirect-pages.njk`.

## Architecture

CWP is an [11ty](https://11ty.dev) project hosted on [GitHub Pages](https://pages.github.com/). The checks in `.github/workflows/ci.yml` build the site and publish it from `main` after they pass.

It uses [Sveltia CMS](https://sveltiacms.app/) for the admin UI at `/admin/`. Sveltia is a drop-in replacement for DecapCMS that reads the same configuration. Editors sign in with a GitHub personal access token, so the admin UI needs no login server.

### Libraries

- All icons are from [Phosphor Icons](https://phosphoricons.com/).
- We use [lite-youtube](https://github.com/justinribeiro/lite-youtube) to improve load times when embedding community meeting videos.
- Site search uses the [Pagefind](https://pagefind.app/) API with a custom UI.

## File structure

- `/_data/` contains text for various static pages throughout the app, most of which admins can edit within DecapCMS.
- `/_includes/css/` contains all CSS for the project. It is then bundled and minifed within `/theme.njk`.
- `/_macros/` contains Nunjucks macros for most of the components we use throughout the site.
- `/admin/` contains the admin UI for this project.
  - `/admin/config.yml` stores all [DecapCMS settings](https://decapcms.org/docs/configuration-options/), including the fields for each content type.
  - `/admin/index.html` references DecapCMS itself, as well as the [preview templates](https://decapcms.org/docs/customization/#registerpreviewtemplate) for each page type.
- `/fonts/` contains CWP's brand typefaces: Libre Franklin and Space Mono. The site hosts fonts locally instead of using the Google Fonts CDN, which keeps page loads fast.
- `/icons/` contains the [Phosphor Icons](https://phosphoricons.com/) we use on the site. We then [bundle these icons into an SVG sprite](https://github.com/patrickxchong/eleventy-plugin-svg-sprite) which we embed in our default layout (`_includes/layouts/default.njk`).

- Most CWP content is stored in Markdown in their respective folders:
  - `/meetings/`
  - `/resources/`
  - `/stories/`
  - `/strategies/`
  - `/topics/`


## Project history

The previous site design is hosted at [bloom-works/child-welfare-playbook](https://github.com/bloom-works/child-welfare-playbook).

For unknown reasons, the `main` branch of that repo has no commits prior to 2024. To browse early versions of the site going back to 2021, switch to [the `NEW-CA-Counties` branch](https://github.com/bloom-works/child-welfare-playbook/tree/NEW-CA-Counties).
