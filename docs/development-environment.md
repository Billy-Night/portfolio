# Development Environment & Deployment

## Purpose

Keep local development, AI-assisted development, and Netlify builds on a consistent Node.js
version. Use the project's checks to validate formatting, lint rules, types, dependency
compatibility, and the production build.

The website uses Astro to generate a static site in `dist/`. Netlify serves that output and
deploys the contact form backend from `netlify/functions/`.

## Node.js and npm

The root [`.nvmrc`](../.nvmrc) selects the preferred Node.js version:

```text
24.18.0
```

The `engines` field in [`package.json`](../package.json) allows Node.js 24.18.0 and later
versions within Node.js 24:

```json
{
  "engines": {
    "node": ">=24.18.0 <25"
  }
}
```

The project does not currently declare a required npm version. Check both tools when
investigating differences between environments:

```bash
node --version
npm --version
```

### Local setup

With Node Version Manager (`nvm`) installed, run these commands from the project root:

```bash
nvm install
nvm use
npm ci
npm run dev
```

Both `nvm install` and `nvm use` read `.nvmrc`. AI-assisted development should use the same
Node.js version and project commands.

`npm ci` installs the dependency versions recorded in `package-lock.json`. It requires the
lockfile to match `package.json` and replaces any existing `node_modules/` installation.
Commit `.nvmrc`, `.npmrc`, `package.json`, `package-lock.json`, and `netlify.toml` so other
environments can use the same configuration.

## Dependency compatibility

The root [`.npmrc`](../.npmrc) contains:

```ini
engine-strict=true
strict-peer-deps=true
```

- `engine-strict` rejects incompatible declared runtime requirements during installation.
- `strict-peer-deps` treats conflicting peer dependencies as installation failures.

Review dependency conflicts before using `--force` or `--legacy-peer-deps`, since those
options can bypass these checks. Consult [security.md](security.md) before addressing
accepted dependency vulnerabilities.

## Project commands

These commands reflect the current scripts in [`package.json`](../package.json):

| Command                    | What it does                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run dev`              | Starts the Astro development server.                                                             |
| `npm run preview`          | Serves the existing production build locally.                                                    |
| `npm run format`           | Applies Prettier formatting.                                                                     |
| `npm run format:check`     | Checks formatting without changing files.                                                        |
| `npm run lint`             | Runs ESLint; errors or any warnings fail the command.                                            |
| `npm run lint:fix`         | Runs ESLint and applies available automatic fixes.                                               |
| `npm run typecheck`        | Runs `astro check`.                                                                              |
| `npm run check`            | Runs formatting, ESLint, and type checks in that order. Stops at the first failure.              |
| `npm run build`            | Runs `npm run check`, then `astro build` to generate `dist/`.                                    |
| `npm run validate`         | Runs `npm run build`; it currently has the same checks as `build`.                               |
| `npm run check:deps`       | Runs the dependency installation dry run described below.                                        |
| `npm run check:security`   | Runs `npm audit` for known dependency vulnerabilities.                                           |
| `npm run check:signatures` | Runs `npm audit signatures` to verify registry signatures and available provenance attestations. |
| `npm run check:outdated`   | Reports outdated dependencies with `npm outdated`.                                               |

For all formatting, lint, type, and build checks before merging or deploying, run:

```bash
npm run validate
```

`validate` calls `build`, which runs formatting, ESLint, and type checks before generating
the site. Each step must succeed before the next starts. Formatting failures, ESLint errors
or warnings, and Astro type errors stop the build. Astro warnings and hints alone do not
fail the type check.

During development, use `npm run check` to run the same checks without generating a build.
There is no need to run it separately before `npm run validate`.

Formatting is configured in [`.prettierrc`](../.prettierrc), with excluded paths in
[`.prettierignore`](../.prettierignore). Lint rules and runtime mappings are configured in
[`eslint.config.mjs`](../eslint.config.mjs). See [tests.md](tests.md) for the checks and failure
conditions. Browser regression tools are run separately as described in
[`scripts/dev/README.md`](../scripts/dev/README.md).

### Dependency installation dry run

After changing dependencies, the lockfile, or Node.js, run:

```bash
npm run check:deps
```

This executes:

```bash
npm ci --dry-run --ignore-scripts --strict-peer-deps --engine-strict
```

The dry run checks the installation plan and declared compatibility without installing
packages or running dependency lifecycle scripts. It does not replace a real installation,
the project checks, or functional tests. Keep dependency security and signature checks
separate from build validation.

## Netlify deployment

The root [`netlify.toml`](../netlify.toml) currently contains:

```toml
[build]
  command = "npm run build"
  publish = "dist"
  functions = "netlify/functions"
```

Netlify reads `.nvmrc` from the site's base directory to select the build's Node.js version.
Keep the base directory at the project root for this configuration. `.nvmrc` takes precedence
over `NODE_VERSION` and the Node.js version selected in the Netlify UI, so a duplicate
`NODE_VERSION` setting is unnecessary. See
[Netlify's build software documentation](https://docs.netlify.com/build/configure-builds/available-software-at-build-time/).

Build dependencies must include `devDependencies`: Prettier, ESLint, their plugins, `@astrojs/check`,
and TypeScript are needed by the build. Ensure Netlify installation settings do not omit them. Netlify documents
that setting `NODE_ENV=production` omits development dependencies during installation; see
[dependency management](https://docs.netlify.com/build/configure-builds/manage-dependencies/).

With the current scripts, Netlify checks formatting, runs ESLint and Astro's type check,
then generates the website. A failed check or build prevents that deployment from being
published; the previous successful production deployment remains available.

Verify the selected Node.js version and executed commands in the Netlify deploy log.

## Maintenance

- Review Node.js security updates regularly. When upgrading, update `.nvmrc`, review the
  `engines.node` range, switch to the new version, and rerun dependency and project checks.
- Keep `package.json` and `package-lock.json` together when changing dependencies.
- Update this document when changing validation scripts or deployment configuration.
