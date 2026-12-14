# Security

## Known dependency vulnerabilities

### SEC-001 — `css-what` vulnerabilities

- **Identified:** 14 December 2026
- **Severity:** Moderate
- **Status:** Temporarily accepted — awaiting upstream remediation
- **Affected package:** `css-what`
- **Dependency chain:** Astro → SVGO → `css-select` → `css-what`
- **Current Astro version:** `7.5.0`
- **Patched css-what version:** `8.1.0`

#### Security advisories

- `GHSA-4x64-245j-54h4`
- `GHSA-2xp8-p559-r942`
- `GHSA-9j36-46c5-8qff`

#### Risk assessment

The website uses Astro's static generation architecture. Exposure is expected to be low, assuming vulnerable SVG and CSS processing occurs only at build time and uses trusted assets.

This assessment must be revisited if untrusted asset processing or server-side functionality is introduced.

#### Remediation decision

- Do not execute `npm audit fix --force`, as the proposed remediation would downgrade Astro to `5.15.9`.
- Avoid overriding transitive dependencies without confirming compatibility.
- Monitor Astro, SVGO and `css-select` for compatible upstream security fixes.

#### Follow-up

- **Review frequency:** Weekly
- **Next review:** 21 December 2026
- **Resolution criteria:** Compatible dependency update removes the reported vulnerabilities, and all project validation checks pass.
