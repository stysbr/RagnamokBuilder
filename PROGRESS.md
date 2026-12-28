# PROGRESS.md — Ragnamox Builder

**Last Updated:** 2026-12-27  
**Current Branch:** `main` (pre-open-source hardening complete, ready for initial commit)  
**Target Stack:** WordPress 6.5+, PHP 8.2+, React 19 + TypeScript + Vite + Zustand + Immer + DOMPurify

## Completed Milestones
- Core theme kernel, PSR-4 autoloader, service container, and WordPress template dispatcher.
- 47 native elements (layout, typography, interactive nested widgets, atomic form builder, dynamic tags, escape hatches) + WooCommerce elements.
- Bricks-inspired React visual editor (`LiveCanvas`, `StructureTree`, `Inspector`, `ClassStateBar`, `HoverStateStudio`, `MotionTimeline` with 58 presets, `GlobalStylesWorkspace`, reusable components with thumbnails).
- Built-in MCP server (`POST /wp-json/ragnamox/v1/mcp`, 27 JSON-RPC 2.0 tools), `stdio-bridge.mjs`, and `agent-bridge.mjs`.
- Full CPT integration, Query Loop engine, SEO/Open Graph/JSON-LD, and Standalone WordPress Theme ZIP compiler.

## Pre-Open-Source Security & Readiness Remediation (2026-12-27)
All CRITICAL (2), HIGH (8), MEDIUM (15), and straightforward LOW audit items were fixed:
- **XSS / Sanitization:** Added `src/Editor/shared/htmlSanitizer.ts` (`DOMPurify` + fixed-point `stripStyleCloseTags`), sanitized all 6 `dangerouslySetInnerHTML` sinks, added `sandbox="allow-same-origin"` on `LiveCanvas`, `ComponentThumbnail`, and `HoverStateStudio`, and added cycle guards to thumbnail/hover recursion.
- **PHP Save & Rendering Hardening:** `ElementTreeNormalizer` strips `_slotHtml`/`_renderHtmlId`; `ComponentElement::isRendering()` gates `SlotElement._slotHtml`; `SaveCoordinator` enforces fail-closed HTML/SVG/rich-text/shortcode/CSS permissions and explicit MCP Bearer context (`McpAuthGuard` + `McpController`), plus shared `prepareComponentElements()` used by `ComponentsController`, `WorkflowTools`, and `PackageImporter`.
- **CSS / Attribute / XXE Hardening:** Added `CssRuleBuilder::stripStyleCloseTags()` (fixed-point) and `sanitizeCssValue()` across `ResponsiveCssCompiler`, `CssVariableManager`, `CodeElement`, and `FrontendStyleEnqueuer`; `GlobalClassRepository::save()` sanitizes class names; `HtmlAttributeBuilder` strips control chars/whitespace before URL scheme check, blocks `srcdoc`, and validates `poster`/`data`/`background`/`srcset`; `SvgSanitizer` rejects `<!DOCTYPE`/`<!ENTITY` and external `url()`.
- **Forms, Export, Importer & Client Mode:** `ElementTreeRenderer::renderForPost()` supplies owning post/template ID to `FormElement`; `FormSubmissionHandler` validates post/form existence, caps payload size/fields, and uses `wp_safe_remote_post()`; `StandaloneThemeCompiler` defaults to `['publish']`, guards `uploads/ragnamox/exports/` with `index.php`/`.htaccess`, and uses random ZIP suffixes; `PackageImporter` allowlists `post_type`, validates components, and applies `wp_slash()` to `template_conditions`; `TemplateAbilities::upsertTemplate()` verifies post type before update; `PageTools::create_page` allowlists `post_type`/`status`; `CapabilityManager::canMutateStructure()` restricts structural REST mutations during Client Mode.
- **Bridges & Frontend Fixes:** `mcp-server/agent-bridge.mjs` fails closed without `RAGNAMOX_BRIDGE_TOKEN` (unless `--insecure-no-auth`), uses `timingSafeEqual`, hides `projectDir` from `/health`, prevents `busy` races, and returns HTTP 413 using `Buffer.byteLength`. `mcp-server/stdio-bridge.mjs` serializes requests, adds 30s timeout, fixes port example to `8088`, and warns on non-localhost HTTP Bearer tokens. Fixed `offcanvas` `Toggle (Close)` interaction schema, `ExportLibraryModal` stale state, `BuilderLayout` history guard, `interactive.ts` idempotency + `CSS.escape()`, `snippetV2.ts` deep sanitization, and `SubmissionsPage` debounce + `Escape`.
- **Open-Source Readiness:** Replaced `LICENSE` with canonical full GNU GPL v2 text, bumped min PHP to `8.2` across `composer.json`/`style.css`/`ci.yml`/`README.md`, added `.github/workflows/release.yml`, updated preset count to `58`, bound `docker-compose.yml` to `127.0.0.1:8088:80`, removed personal paths/IPs/`.local` placeholders/hardcoded setup passwords, and added `ABSPATH` guards to `BuilderBootstrap.php`, `StandaloneThemeCompiler.php`, and `DatabaseMigrator.php`.

## Next Step
1. Install Composer dev dependencies (`composer install`) when network/tooling is available and run `composer lint` (PHPStan) and `composer test` (PHPUnit).
2. Create the initial Git commit and tag `v0.1.0` to trigger `.github/workflows/release.yml`.
