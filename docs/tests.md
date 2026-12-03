# Tests

The automatic checks this site has, where each one runs, and how to prove it still works.

## Type check in the build

**What it catches:** type errors in the `.astro` and `.ts` files, such as a wrong prop, a missing import or an undefined variable.

**How it works:** the `build` script in [package.json](../package.json) is `astro check && astro build`. The check runs first, and the site is only built if it reports no errors. Warnings and hints do not stop the build.

**Where it runs:**

| Where                      | Command                                                | What a type error does                                     |
| -------------------------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| On your machine            | `npm run build`                                        | The build stops with exit code 1, before any page is built |
| Netlify, on a pull request | `npm run build` (from [netlify.toml](../netlify.toml)) | The `deploy-preview` check on the pull request fails       |
| Netlify, on `main`         | `npm run build`                                        | The deploy fails and the live site stays as it was         |

The type check has no line of its own in the list of checks on a pull request. It is part of the `netlify/…/deploy-preview` check, and the error itself is in that check's build log.

GitHub shows the failed check but does not block the merge unless `main` has a branch protection rule that requires it.

**To run the check alone, without building:** `npm run astro check`. Expect 0 errors, 0 warnings and 0 hints.

**Proved on 2026-12-01 (pull request #52):** a file with a deliberate error was pushed to the branch.

```ts
// src/typecheck-test.ts
export const deliberateTypeError: number = "not a number";
```

- Locally, `npm run build` stopped with `ts(2322): Type 'string' is not assignable to type 'number'` and exit code 1.
- On Netlify, the deploy preview failed.
- With the file removed, the build passed again and all 22 pages were built.

**To prove it again:** on a branch, add that file, push, and open a pull request. The deploy preview should fail. Remove the file before merging.
