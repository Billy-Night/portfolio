# Billy Nightingale – Web Design & Development Studio

The website for [billynightingale.com](https://www.billynightingale.com/), in English and French. Built with [Astro](https://astro.build/) as a fully static site and hosted on Netlify.

Use Node.js `24.18.0`, selected by [`.nvmrc`](.nvmrc). The supported range in
[`package.json`](package.json) is `>=24.18.0 <25`.

- [Development environment and deployment](docs/development-environment.md): local setup, dependency checks, and Netlify configuration.
- [Checks and tests](docs/tests.md): formatting, linting, type checks, and how failures stop a build.
- [Dependency security](docs/security.md): known vulnerabilities and remediation decisions.

## Commands

| Command                | What it does                                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`               | Install the dependency versions in `package-lock.json`; use `nvm install` and `nvm use` first.                                         |
| `npm run dev`          | Start the local dev server                                                                                                             |
| `npm run build`        | Check formatting, linting, and types, then build the site into `dist/`. Stops at the first failed step.                                |
| `npm run validate`     | Run `npm run build`, including all checks.                                                                                             |
| `npm run preview`      | Serve the built site locally                                                                                                           |
| `npm run check`        | Check formatting, linting, and types without building. Stops at the first failed step.                                                 |
| `npm run format`       | Apply [Prettier](https://prettier.io/) formatting using [`.prettierrc`](.prettierrc), respecting [`.prettierignore`](.prettierignore). |
| `npm run format:check` | List the files Prettier would change, without changing them                                                                            |
| `npm run lint`         | Run [ESLint](eslint.config.mjs); errors and warnings fail the command.                                                                 |
| `npm run lint:fix`     | Run ESLint and apply available automatic fixes.                                                                                        |
| `npm run typecheck`    | Run `astro check` alone: wrong props, missing imports, and undefined variables.                                                        |

## Structure

```
src/
  pages/            One file per URL. French pages are in pages/fr/.
                    sitemap.xml.ts writes /sitemap.xml from the list of pages at build time.
  layouts/          BaseLayout.astro: the whole <head> (meta tags, canonical, hreflang, social tags, structured data)
  components/       Header, Footer, NotFound
  components/consent/  The cookie banner and the analytics it gives consent to, with its own README.
  assets/images/    Photos. Astro's <Image> serves them from /_astro/ as WebP, in several widths (see "Adding a photo").
  i18n/routes.ts    Every page URL in both languages. Canonicals, hreflang and the language switch come from here.
  data/company-info.ts  The business's details, written once: name, address, phone, email, profile links,
                    opening hours. The structured data, footer, menu and contact sections read them from here.
  data/schema.ts    Shared structured data (the business and the person, used across the pages)
  scripts/          One script per feature (header menu, reviews, timeline, contact form...).
                    Each component imports the one it needs, so a page only loads the scripts it uses.
  styles/           The stylesheet, one file per part of the site. Joined into public/css/style.css (see styles/README.md).
  utils/            assetUrl(): adds a content hash to /css/style.css
public/             Served as-is: the social preview image, logos, icons, fonts, robots.txt, llms.txt,
                    the Markdown copies of each page, and Netlify's _redirects and _headers
netlify/functions/  contact.js: the contact form backend (forwards to a Make.com webhook, and emails an alert if that fails)
scripts/            seo_snapshot.py: compares what search engines see in two builds. dev/: regression tests for behaviour, layout and images
```

## URLs must not change

The live URLs have no trailing slash (`/about`, `/fr/a-propos`), except the two homepages (`/` and `/fr/`). `astro.config.mjs` keeps it that way with `build.format: 'preserve'` and `trailingSlash: 'never'`. To add a page, add it to `src/i18n/routes.ts`, create the page file in both languages, and add it to `public/sitemap.xml`.

## Adding a photo

Put the photo in `src/assets/images/`, about twice as wide as the widest it will be displayed. Import it in the component and use Astro's own `Image`:

```astro
---
import { Image } from "astro:assets";
import photo from "../../assets/images/portraits/my_photo.webp";
---

<Image
  src={photo}
  alt="…"
  class="…"
  widths={[600, 900, 1200]}
  sizes="(max-width: 800px) 100vw, 50vw"
  quality={90}
/>
```

Astro makes WebP versions of the file at build time, and the browser downloads the smallest one that is sharp enough for the screen. Your file itself is not served by the page.

- **`widths`** lists the versions to make, in pixels: from about the narrowest the photo is displayed to twice the widest, so that sharp screens have enough pixels. Astro never makes one wider than your file; it stops at the file's width.
- **`sizes`** tells the browser how wide the photo is displayed, so that it can choose a version before the styles have loaded. The example reads "the full window up to 800px, then half the window". Use plain `px` and `vw` values. Never give a value smaller than the photo is really displayed: the browser would pick a version that is too small and the photo would look soft.
- **`quality={90}`** is the level every photo uses. Write it on each photo: it is part of the generated file's name, so changing it makes new files. A quality set once in `astro.config.mjs` is not, and changing it there would leave the old files in the build cache and in visitors' browsers.
- **`width`** only when the file is much wider than the largest version, for example a 6000px screenshot: `width={1200}`. Without it Astro also makes a full-size version for the plain `src` address, which is the one search engines index.
- **`loading="eager" fetchpriority="high"`** only for the one photo visible when the page first opens. The others load as the visitor scrolls to them.

The size of the photo on the page comes from its CSS, not from these values. After adding or changing a photo, run the image comparison in [scripts/dev/README.md](scripts/dev/README.md): it checks the position and size of every image at seven window widths, and reports any that would be less sharp than before.

The originals are also copied to `dist/assets/` on every build (see `legacyImageUrls` in `astro.config.mjs`), so the image addresses the site used before Astro keep working.

## Checking what search engines see

`scripts/seo_snapshot.py` records what search engines see on every page: title, meta tags, canonical, hreflang, structured data, headings, links, image alt text and visible text. It was written to prove that the move to Astro changed none of it. The stored baseline from that move is gone: the site now changes on purpose, so the tool compares the build before a change with the build after it.

```bash
npm run build && rm -rf /tmp/dist-before && cp -R dist /tmp/dist-before    # before the change
# ...make the change...
npm run build
python3 scripts/seo_snapshot.py snapshot /tmp/dist-before /tmp/seo-before.json
python3 scripts/seo_snapshot.py compare /tmp/seo-before.json dist           # lists every difference
```

It does not read styles or scripts, so it is only worth running for a change to markup, content or configuration. The second argument of `compare` can also be a web address, to compare with a deploy preview or the live site.

To check one build on its own (canonicals, hreflang pairs, sitemap coverage and internal links):

```bash
python3 scripts/seo_snapshot.py snapshot dist /tmp/seo.json
python3 scripts/seo_snapshot.py check /tmp/seo.json
```

## Deployment

Netlify builds from [`netlify.toml`](netlify.toml) (`npm run build`, publishing `dist/`). Formatting, ESLint, and type checks must pass before Astro builds the site; a failed check prevents that deployment from being published. See [development environment and deployment](docs/development-environment.md#netlify-deployment).

The contact function needs the `MAKE_FORM_API` environment variable. To email you when a message cannot be delivered to Make, it also needs `BREVO_API_KEY` and `ALERT_EMAIL_TO` (and optionally `ALERT_EMAIL_FROM`): see `netlify/functions/contact.js`. The production site sits behind Cloudflare, which rewrites email links and adds its own block to `robots.txt`.

Open work is listed in [TODO.md](TODO.md). How the site came to be built this way, and what was checked along the way, is in [docs/migration-record.md](docs/migration-record.md).
