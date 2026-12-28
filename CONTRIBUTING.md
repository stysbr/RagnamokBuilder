# Contributing to Ragnamox Builder

Thanks for contributing to **Ragnamox Builder**! Please follow these guidelines to keep the codebase modular, fast, and secure.

## Core Principles

1. **Single Responsibility (SRP) & Anti-God-Object**
   - Keep each PHP class and React component focused on one job.
   - New elements live in `src/Php/Elements/Catalog/` (1 file = 1 element).
   - Split growing state logic into `src/Editor/store/slices/`.
2. **WordPress Security Hygiene**
   - Every PHP file under `src/Php/` starts with `declare(strict_types=1);`, its `namespace`, and `if (!defined('ABSPATH')) { exit; }`.
   - Always check capabilities (`current_user_can(...)`) and nonces on state-changing routes/forms.
   - Escape all output according to context (`esc_html`, `esc_attr`, `esc_url`, `wp_kses_post`).
   - Respect `unfiltered_html` for raw HTML/code/head fields.
3. **Zero External Lock-in**
   - Do not add external telemetry, tracking, or license verification calls.
4. **Update `CODEBASE_MAP.md`**
   - When adding, removing, or moving modules/routes, add a brief entry to `CODEBASE_MAP.md`.

## Local Setup

```bash
npm install
npm run typecheck
npm run test -- --run
npm run build
```

## Pull Request Checklist

- Keep diffs focused on the issue or feature described.
- Include unit tests in `tests/Editor/` (Vitest) or `tests/Php/` (PHPUnit) for pure logic changes.
- Verify `npm run typecheck`, `npm run test -- --run`, and `npm run build` pass.
- Ensure changed PHP files pass `php -l`.
- Describe how to verify the change (and attach screenshots for UI updates).
