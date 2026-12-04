// Joins the files in src/styles/ into the one stylesheet the site serves,
// public/css/style.css. The files are joined in the order of their names
// (01-tokens.css first, 09-reduced-motion.css last) and nothing in them is
// changed: public/css/style.css stays readable, with its comments.
//
// astro.config.mjs runs this at the start of every build and dev session, and
// again whenever a file in src/styles/ is saved. To run it by hand:
//   node scripts/build-styles.mjs
//
// A build also minifies the copy it puts in dist/ (minifyStylesheet below).
// The copy in public/, which `npm run dev` serves, is never minified.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const stylesDir = join(root, "src", "styles");
const outFile = join(root, "public", "css", "style.css");

const HEADER = `/* GENERATED FILE: do not edit, your changes would be overwritten.
   The stylesheet is written in src/styles/, one file per part of the site,
   and joined into this file by scripts/build-styles.mjs. Each part below is
   marked with the file it came from. See src/styles/README.md. */
`;

/** Writes public/css/style.css. Returns true if the file changed. */
export function buildStylesheet() {
  const files = readdirSync(stylesDir)
    .filter((name) => name.endsWith(".css"))
    .sort();
  const parts = files.map(
    (name) =>
      `/* ===== src/styles/${name} ===== */\n\n${readFileSync(join(stylesDir, name), "utf8").trim()}\n`,
  );
  const css = [HEADER, ...parts].join("\n");
  if (existsSync(outFile) && readFileSync(outFile, "utf8") === css) return false;
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, css);
  return true;
}

/**
 * Minifies a built stylesheet in place (dist/css/style.css): comments and
 * spaces are removed, which halves what every page downloads before it can
 * show. `targets` are the oldest browsers to write for, the same as
 * `cssTarget` in astro.config.mjs: they keep the -webkit- line of each
 * backdrop-filter pair, which Safari before version 18 needs.
 *
 * Uses lightningcss, which Astro's build tool (Vite) already installs. If it
 * cannot be loaded the file is left as it is: longer, but it works the same.
 *
 * @param {string} file
 * @param {{ chrome: number, firefox: number, safari: number }} targets Browser versions, e.g. { safari: 14 }
 */
export async function minifyStylesheet(file, targets) {
  if (!existsSync(file)) return;
  let transform;
  try {
    ({ transform } = await import("lightningcss"));
  } catch {
    console.warn("lightningcss not found: css/style.css is left unminified");
    return;
  }
  const { code } = transform({
    filename: file,
    code: readFileSync(file),
    minify: true,
    // lightningcss counts versions as major * 65536 (+ minor * 256)
    targets: Object.fromEntries(
      Object.entries(targets).map(([name, version]) => [name, version << 16]),
    ),
  });
  writeFileSync(file, code);
}

// Run directly: node scripts/build-styles.mjs
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const changed = buildStylesheet();
  console.log(
    changed ? "public/css/style.css written" : "public/css/style.css is already up to date",
  );
}
