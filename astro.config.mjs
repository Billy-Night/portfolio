// @ts-check
import { defineConfig } from "astro/config";
import { cp } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildStylesheet, minifyStylesheet, stylesDir } from "./scripts/build-styles.mjs";

// The oldest browsers the styles are written for. Naming an older Safari keeps
// the -webkit- line of each backdrop-filter pair when styles are minified:
// without it the glass panels lose their blur in Safari before version 18
// (iPhones on iOS 17 and older).
const CSS_BROWSERS = { chrome: 100, firefox: 100, safari: 14 };

/**
 * Photos live in src/assets/images/ and are optimised by Astro, which serves
 * them from /_astro/ under new, hashed names. Before that they were served
 * from /assets/ (for example /assets/portraits/x.webp), and those addresses
 * are indexed by Google Images and used in the structured data.
 *
 * This copies the originals to dist/assets/ after each build, so every old
 * image URL keeps working. No page links to these copies any more.
 *
 * @returns {import('astro').AstroIntegration}
 */
function legacyImageUrls() {
  return {
    name: "legacy-image-urls",
    hooks: {
      "astro:build:done": async ({ dir }) => {
        const from = fileURLToPath(new URL("./src/assets/images/", import.meta.url));
        const to = fileURLToPath(new URL("./assets/", dir));
        await cp(from, to, { recursive: true, force: false, errorOnExist: false });
      },
    },
  };
}

/**
 * The stylesheet is written as separate files in src/styles/ and served as
 * one file, public/css/style.css. This joins them (scripts/build-styles.mjs)
 * when a build or dev session starts, and in dev again each time one of the
 * files is saved, then reloads the page. A build also minifies its own copy,
 * dist/css/style.css.
 *
 * @returns {import('astro').AstroIntegration}
 */
function stylesheet() {
  return {
    name: "stylesheet",
    hooks: {
      "astro:config:setup": () => {
        buildStylesheet();
      },
      "astro:server:setup": ({ server }) => {
        server.watcher.add(stylesDir);
        server.watcher.on("all", (_event, file) => {
          if (!file.startsWith(stylesDir) || !file.endsWith(".css")) return;
          if (buildStylesheet()) server.ws.send({ type: "full-reload" });
        });
      },
      "astro:build:done": async ({ dir }) => {
        await minifyStylesheet(fileURLToPath(new URL("./css/style.css", dir)), CSS_BROWSERS);
      },
    },
  };
}

export default defineConfig({
  site: "https://www.billynightingale.com",
  // Keep URLs identical to the pre-Astro site: /about, /fr/a-propos, /fr/
  trailingSlash: "never",
  build: {
    format: "preserve", // about.astro -> about.html, fr/index.astro -> fr/index.html
    // Component styles go straight into each page's <head>. Left to itself,
    // Astro moves the larger ones into extra files, and a page then waits
    // for two or three stylesheets, not one, before it can show anything.
    inlineStylesheets: "always",
  },
  // Keep HTML output readable/diffable during the 1:1 port.
  // "astroCompressHTML" in .prettierrc must say the same as this. It tells
  // Prettier which whitespace Astro keeps: if the two disagree, formatting a
  // file adds or removes spaces on the page.
  compressHTML: false,
  // How a component's scoped styles are tied to its own elements. 'where' adds
  // no weight to a rule, so scoping a component cannot change which rule wins
  // against the shared styles in src/styles/. (Astro's default, 'attribute',
  // makes every scoped rule outrank an unscoped one of the same shape.)
  scopedStyleStrategy: "where",
  // When a visitor rests the pointer on a link to another page of the site, or
  // tabs to it, the browser starts loading that page, so it opens at once when
  // they click. Only the page's HTML is fetched: none of its scripts run, so
  // analytics do not count a visit. Visitors in data-saver mode, or on a slow
  // connection, load it only when they press the link. To leave one link out:
  // <a href="..." data-astro-prefetch="false">
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "hover",
  },
  integrations: [stylesheet(), legacyImageUrls()],
  vite: {
    build: {
      // Styles written inside components are minified by Astro, for the
      // browsers named in CSS_BROWSERS at the top of this file.
      cssTarget: Object.entries(CSS_BROWSERS).map(([name, version]) => name + version),
    },
  },
});
