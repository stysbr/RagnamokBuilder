---
description: Core governance, SRP/Anti-God-Object rules, and mandatory Codebase Map protocol for Ragnamok Builder.
---

# AGENTS.md — Ragnamok Builder Project Rules

> **Read at the start of every session:** Before reading raw source files or making edits, review `CODEBASE_MAP.md` and `PROGRESS.md` to stay aligned with repository architecture and save context tokens.

## 1. Project Identity & Constraints
- **Project:** **Ragnamok Builder** — WordPress Visual Website Builder Theme (100% clean-room implementation).
- **Locked Stack:**
  - **Distribution:** Full WordPress Theme (`ragnamok-builder`, PHP 8.2+, WordPress 6.5+, PSR-4 `Ragnamok\`).
  - **Editor UI:** React 19 + TypeScript (strict) + Vite + Zustand + Immer + DOMPurify.
  - **Frontend Runtime:** Modular Vanilla TypeScript (zero jQuery), CSS Cascade Layers (`@layer ragnamok`).
- **Zero External Lock-in:** Never add external license servers, remote activations, or third-party telemetry.
- **Clean-Room Rule:** Never copy raw code from commercial themes or plugins. Write clean, modular, tested code.
- **Core Principles:**
  - **Agent-First:** Native MCP server (`POST /wp-json/ragnamok/v1/mcp`) + local CLI agent bridge (`mcp-server/agent-bridge.mjs`).
  - **Adjustable:** Universal Bricks-inspired visual inspector on every element (class-first, Flex/Grid visual controls, pseudo-states, responsive breakpoints, GSAP motion/scroll timelines).
  - **Token-Efficient:** Visual tweaks happen directly in the UI; AI agents use CSS variables, global classes, reusable components, scoped `#rgm_id`, and compact MCP outputs.
- **Essential-Only & Unbounded Output:** Focus on core layout/typography/interactive/form elements plus escape hatches (`custom-html`, `code`, `shortcode`, `template`, `svg`, custom HTML tags & attributes).
- **WooCommerce & Standalone Export:** Maintain clean rendering/CSS separation so pages compile into a Standalone Production WordPress Theme ZIP via `Exporter/`.

## 2. Naming & Prefix Conventions
- **PHP Namespace:** `Ragnamok\` mapped to `src/Php/`.
- **Hooks, Options, Post Meta, CPT, DB Tables:** `ragnamok_` prefix (private meta: `_ragnamok_*`).
- **CSS Classes:** `rgm-` for frontend output; `rgm-ed-` for visual editor UI.
- **REST API Namespace:** `ragnamok/v1` (`/wp-json/ragnamok/v1/...`).
- **i18n Text Domain:** `ragnamok`.

## 3. Strict SRP & Anti-God-Object Rules
Every file, class, and component must have a single responsibility.

### 3.1 Size & Complexity Targets
| Unit | Soft Target | Hard Limit (Split) |
|---|---:|---:|
| PHP Class (`src/Php/**/*.php`) | ≤ 250 lines | **≤ 400 lines** |
| React Component (`src/Editor/**/*.tsx`) | ≤ 150 lines | **≤ 250 lines** |
| TS Store Slice / Service / Hook | ≤ 200 lines | **≤ 300 lines** |
| Single Method / Function | ≤ 35 lines | **≤ 60 lines** |
| Constructor Dependencies (PHP) | ≤ 4 | **≤ 5** |

### 3.2 Architecture Boundaries
- Avoid monolithic catch-all files (`helpers.php`, `utils.php`, `App.tsx`, etc.).
- Split by role: `Registry`, `Repository`, `Validator`/`Normalizer`, `Compiler`/`Builder`, `Renderer`, `Controller`, `HookRegistrar`.
- Dependency direction (no circular imports):
  - `Domain / Contracts / Schema` <- `Services / Compilers / Repositories` <- `Controllers / Renderers / Hooks / UI`.
- Root WordPress templates (`header.php`, `single.php`, `page.php`, etc.) delegate rendering to `Ragnamok\Rendering\TemplateDispatcher`.
- Presentational React components must not call `fetch()` directly; use the API client and Zustand store slices.

## 4. Codebase Map & Progress Protocol
- Update `CODEBASE_MAP.md` whenever files, modules, REST endpoints, DB tables, CPTs, or important hooks are added, removed, moved, or renamed.
- Update `PROGRESS.md` concisely when completing milestones (what changed, files touched, and exact next step).
- See `.agents/rules/codebase-map-protocol.md` for details.

## 5. Security, Performance & Verification
- **Security:**
  - All write endpoints (REST/AJAX) must verify nonce, `current_user_can(...)`, and input validation.
  - All custom SQL queries must use `$wpdb->prepare()` and `$wpdb->esc_like()` for `LIKE` patterns.
  - All HTML output must be escaped (`esc_html`, `esc_attr`, `esc_url`, `wp_kses_post`); inline SVG must pass through `SvgSanitizer`; client `dangerouslySetInnerHTML` sinks must use `sanitizeEditorHtml`/`sanitizeEditorSvg` (`DOMPurify`).
  - Dynamic PHP execution runs only when explicitly enabled by an admin and verified by `CodeSignatureGuard` HMAC signature.
- **Verification Gate:**
  - PHP: `php -l` across all PHP files + `composer validate --strict` (plus PHPStan/PHPUnit once Composer dev deps are installed).
  - TypeScript/React: `npm run typecheck`, `npm run test -- --run`, and `npm run build`.
  - Keep `CODEBASE_MAP.md` synchronized with the actual directory tree.

## 6. Domain Rules
- Backend PHP & WordPress: `.agents/rules/php-srp-architecture.md`
- Frontend React + TS Editor: `.agents/rules/react-editor-architecture.md`
- Codebase Map Protocol: `.agents/rules/codebase-map-protocol.md`
