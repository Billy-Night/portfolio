# Tests

The automatic checks this site has, where each one runs, and how to prove it still works.
For setup and dependency commands, see [development-environment.md](development-environment.md).

## Checks before the build

The scripts in [package.json](../package.json) connect validation to every production build:

```json
{
  "typecheck": "astro check",
  "check": "npm run format:check && npm run lint && npm run typecheck",
  "build": "npm run check && astro build",
  "validate": "npm run build"
}
```

Both lint commands run `astro sync` before ESLint to generate `.astro/types.d.ts`.
These declarations supply the types for imported images and `import.meta.env`.
Generating them first makes type-aware linting work in a clean checkout, including
Netlify, before `astro check` or `astro build` has run.

Each step must pass before the next starts:

| Step             | Command                | What fails the step                                                                                                   | Configuration                                                               |
| ---------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Formatting       | `npm run format:check` | Files that do not match Prettier's formatting, or a formatting error.                                                 | [`.prettierrc`](../.prettierrc) and [`.prettierignore`](../.prettierignore) |
| Linting          | `npm run lint`         | ESLint errors or warnings; the script sets `--max-warnings 0`.                                                        | [`eslint.config.mjs`](../eslint.config.mjs)                                 |
| Types            | `npm run typecheck`    | Astro or TypeScript errors, such as wrong props, missing imports, or undefined variables in `.astro` and `.ts` files. | [`tsconfig.json`](../tsconfig.json)                                         |
| Production build | `astro build`          | An error generating the static website.                                                                               | [`astro.config.mjs`](../astro.config.mjs)                                   |

Astro warnings and hints alone do not fail the type check. ESLint warnings fail linting.
The formatting and lint checks do not automatically modify files. Use `npm run format` or
`npm run lint:fix` to apply available fixes, then review the changes and rerun the checks.

To run formatting, linting, and type checks without building:

```bash
npm run check
```

To run all checks and build the website:

```bash
npm run validate
```

`npm run build` performs the same work as `npm run validate`. There is no need to run
`npm run check` separately before either command.

## Where the build checks run

**Where it runs:**

| Where                      | Command                                                | What a failed check does                                   |
| -------------------------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| On your machine            | `npm run build`                                        | The build stops with exit code 1, before any page is built |
| Netlify, on a pull request | `npm run build` (from [netlify.toml](../netlify.toml)) | The `deploy-preview` check on the pull request fails       |
| Netlify, on `main`         | `npm run build`                                        | The deploy fails and the live site stays as it was         |

Formatting, linting, and type checks are part of the Netlify build, rather than separate
pull request checks. A failure appears in the `netlify/…/deploy-preview` build log.

GitHub shows the failed check but does not block the merge unless `main` has a branch protection rule that requires it.

**To run the type check alone:** `npm run typecheck`. Aim for 0 errors, 0 warnings, and 0 hints.

Browser behaviour, layout, and image regression tools are run separately; see
[`scripts/dev/README.md`](../scripts/dev/README.md). Dependency vulnerability and signature
checks are also separate from the build; see
[development-environment.md](development-environment.md#project-commands) and
[security.md](security.md).

## Historical verification of the type check

**Proved on 2026-12-01 (pull request #52):** a file with a deliberate error was pushed to the branch.

```ts
// src/typecheck-test.ts
export const deliberateTypeError: number = "not a number";
```

- Locally, `npm run build` stopped with `ts(2322): Type 'string' is not assignable to type 'number'` and exit code 1.
- On Netlify, the deploy preview failed.
- With the file removed, the build passed again and all 22 pages were built.

**To prove it again:** on a branch, add that file and run `npm run validate`. The type check
should stop the build after formatting and linting pass. Push and open a pull request to
verify the Netlify deploy preview also fails. Remove the file before merging.
