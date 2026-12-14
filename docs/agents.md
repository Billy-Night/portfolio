# Project guidance

## Validation

- Follow the [development environment setup](development-environment.md#local-setup).
- Run `npm run check` after implementation changes to check formatting, linting, and types.
- Run `npm run validate` before merging or deploying. It runs the same checks, then builds
  the site; there is no need to run `check` again first.
- See [tests.md](tests.md) for failure conditions and regression test guidance.

## Dependency security

- Consult [security.md](security.md) before addressing known
  dependency vulnerabilities.
- Follow the [dependency compatibility](development-environment.md#dependency-compatibility)
  and [maintenance procedures](development-environment.md#maintenance).
- Do not bypass accepted remediation decisions
  without approval.
- Update security documentation when vulnerabilities
  are identified, reassessed or resolved.
