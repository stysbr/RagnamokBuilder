# Changelog

All notable changes to **Ragnamox Builder** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1] - 2026-12-27

### Added
- Column layout preset picker on the empty canvas (`1`, `50/50`, `3`, `4`, `33/67`, `67/33`, `25/50/25`) with visual bar previews.
- Inline steppers (`▲`/`▼` + `ArrowUp`/`ArrowDown`, `Shift` for ×10), automatic `auto` normalization, `clamp()`/`calc()` expression support, and live typed variable autocomplete in `UnitValueInput`.
- Strict property-scoped CSS variable filtering (`padding`, `margin`, `gap`, `radius`, `borderWidth`, `width`, `height`, `fontSize`, `lineHeight`, `letterSpacing`, `color`) across both inline autocomplete and the globe picker.

### Changed
- `SpacingBoxControl` (`Padding`, `Margin`, `Border Width`, `Border Radius`) now uses `UnitValueInput` per side, collapses to a single input when linked, and expands to 4 independent side rows when unlinked.
- `HoverTooltip` now targets buttons/tool icons only, excludes the canvas iframe area, waits 550ms after the cursor stops, and anchors cleanly to the button.
- Empty canvas **Templates** and **Layout Guide (`?`)** buttons are marked as *Coming soon* until those workflows ship.

### Fixed
- Blank screen when opening Global Styles caused by palette swatches stored with legacy `value` instead of `raw`; normalized in `ColorPaletteRepository` and guarded in `PalettesSection` and `StyleGuidePreview`.

## [0.1.0] - 2026-12-27

### Added
- Visual Builder shell (React 19 + TypeScript + Vite) with isolated iframe `LiveCanvas`, drag-and-drop editing, undo/redo, command palette (`Ctrl+K`), page switcher, and collapsible left/right panel edge handles.
- 47 native elements including layout primitives, interactive nested widgets (`tabs-nested`, `accordion-nested`, `dropdown`, `toggle`, `offcanvas`, `back-to-top`), atomic form builder (7 field elements), WordPress dynamic tags, and `custom-html` / `code` escape hatches.
- Built-in MCP server (`POST /wp-json/ragnamox/v1/mcp`) with 27 JSON-RPC 2.0 tools, STDIO bridge (`mcp-server/stdio-bridge.mjs`), and local CLI agent bridge (`mcp-server/agent-bridge.mjs`).
- Bricks-style Class & State bar with custom autocomplete dropdown, right-click class actions (rename/duplicate/lock/delete), pseudo-state dropdown with active chip, responsive breakpoints, and custom breakpoint creator.
- Framer-style side-by-side Hover & State Studio (`Default`, `Hover`, `Focus`, `Pressed`) with forced preview CSS, transition tester, and pure CSS output.
- GSAP Motion Studio with 58 presets, ephemeral *select -> live preview -> save & apply* workflow, pinned toolbar, live Canvas scrubber, per-field reset icons, and right-click context menu.
- Global Styles Workspace (palettes, CSS variables, global classes, theme styles, breakpoints, self-hosted fonts, and lazy-loaded 1,961 Google Fonts catalog).
- Reusable Components with `{{prop:key}}` bindings, `slot` children, master inline edit mode, live thumbnail preview cards, and portable JSON snippet copy/paste.
- Full CPT integration, Query Loop engine, built-in SEO/Open Graph/JSON-LD (auto-yields to Rank Math/Yoast/SEOPress), and Standalone WordPress Theme ZIP exporter with dynamic PHP CPT templates.
- Security hardening across REST controllers, form submissions, SVG sanitization, `unfiltered_html` guards, and `ABSPATH` guards.
