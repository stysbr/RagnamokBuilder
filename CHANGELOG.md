# Changelog

All notable changes to **Ragnamok Builder** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-27

### Added
- Visual Builder shell (React 19 + TypeScript + Vite) with isolated iframe `LiveCanvas`, drag-and-drop editing, undo/redo, command palette (`Ctrl+K`), page switcher, and collapsible left/right panel edge handles.
- 47 native elements including layout primitives, interactive nested widgets (`tabs-nested`, `accordion-nested`, `dropdown`, `toggle`, `offcanvas`, `back-to-top`), atomic form builder (7 field elements), WordPress dynamic tags, and `custom-html` / `code` escape hatches.
- Built-in MCP server (`POST /wp-json/ragnamok/v1/mcp`) with 27 JSON-RPC 2.0 tools, STDIO bridge (`mcp-server/stdio-bridge.mjs`), and local CLI agent bridge (`mcp-server/agent-bridge.mjs`).
- Bricks-style Class & State bar with custom autocomplete dropdown, right-click class actions (rename/duplicate/lock/delete), pseudo-state dropdown with active chip, responsive breakpoints, and custom breakpoint creator.
- Framer-style side-by-side Hover & State Studio (`Default`, `Hover`, `Focus`, `Pressed`) with forced preview CSS, transition tester, and pure CSS output.
- GSAP Motion Studio with 58 presets, ephemeral *select -> live preview -> save & apply* workflow, pinned toolbar, live Canvas scrubber, per-field reset icons, and right-click context menu.
- Global Styles Workspace (palettes, CSS variables, global classes, theme styles, breakpoints, self-hosted fonts, and lazy-loaded 1,961 Google Fonts catalog).
- Reusable Components with `{{prop:key}}` bindings, `slot` children, master inline edit mode, live thumbnail preview cards, and portable JSON snippet copy/paste.
- Full CPT integration, Query Loop engine, built-in SEO/Open Graph/JSON-LD (auto-yields to Rank Math/Yoast/SEOPress), and Standalone WordPress Theme ZIP exporter with dynamic PHP CPT templates.
- Security hardening across REST controllers, form submissions, SVG sanitization, `unfiltered_html` guards, and `ABSPATH` guards.
