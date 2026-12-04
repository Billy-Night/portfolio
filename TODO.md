# To do

Improvements that are agreed in principle and not started. Each is its own branch.

## Content Security Policy: enforce it

The policy in [public/_headers](public/_headers) is in report-only mode: the browser logs what the policy would block, and blocks nothing. Waiting on purpose, until a Google Ads campaign is running:

1. Arrive on the live site as if from an ad click, with cookies accepted, and open a few pages.
2. Check the browser's console for messages starting with `[Report Only]`. Each one names an address the policy would have blocked: add it to the policy if it is legitimate.
3. When there are none, rename the header from `Content-Security-Policy-Report-Only` to `Content-Security-Policy`.

Do not enforce it before that check: a missing address would silently break ad conversion tracking.

To address before or when enforcing, from the audit of 2026-12-03 (the notes are also at the top of `public/_headers`):

- **Reports go nowhere.** Each browser only writes them in its own console. Seeing what real visitors trigger needs an address to receive reports (a small Netlify function that logs them, or a service such as report-uri.com), a `Reporting-Endpoints` header naming it, and `report-to <name>` in the policy.
- **`script-src` is weak as written.** `'unsafe-inline'` with a list of addresses stops little. The stronger form is a hash for each inline script plus `'strict-dynamic'`. Cloudflare's injected scripts need checking first: a hash cannot cover a script that changes on each request.
- **`base-uri 'self'` can become `base-uri 'none'`.** No page uses a `<base>` tag.
- **Trusted Types** (`require-trusted-types-for 'script'`) is not in the policy. It would block the analytics loader in `src/components/consent/consent.js` and GSAP's SplitText (the menu letters) until both are adapted. Try it in report-only first.
  With cookies accepted and no campaign running, the live site showed no reports on 2026-11-23, and none appeared while links were hovered on 2026-11-26.

## Images

Every photo goes through Astro's `<Image>` at quality 90, in two to four widths (see "Adding a photo" in [README.md](README.md)). Open questions, not started:

- **The uncompressed originals.** The files in `src/assets/images/` are already WebP at about quality 95, so each generated version is a second lossy pass. With the PNG or JPEG exports in their place, Astro would compress each photo once, and a lower quality could be tried without the softening seen at quality 80.
- **AVIF.** Astro's `<Picture>` can offer AVIF with WebP as the fallback. Measured on five photos on 2026-12-03, AVIF was 10 to 30% smaller than WebP at the same closeness to the original. It adds a `<picture>` element around each image, which the layout would need checking against.
- **The Landes phone screens.** `LandesPhone.astro` still serves its six 800px originals (about 60 KB each, one loaded at first), because its script swaps the image address and does not use `<Image>`.

Any change here must be checked with the image comparison in `scripts/dev/README.md` (position, size and sharpness at seven widths).
