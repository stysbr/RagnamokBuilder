<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/brand/ragnamok-wordmark-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/brand/ragnamok-wordmark-light.svg" />
    <img alt="Ragnamok Builder" src="./assets/brand/ragnamok-wordmark-dark.svg" width="280" />
  </picture>
</p>

# Ragnamok Builder

**Agent-First · Adjustable · Token-Efficient** WordPress Visual Website Builder Theme.

Ragnamok Builder is a clean-room WordPress theme combining a fast Bricks-inspired visual builder (React 19 + TypeScript + Vite) with a built-in Model Context Protocol (MCP) server (`POST /wp-json/ragnamok/v1/mcp`), side-by-side hover state authoring, GSAP Motion Studio, reusable components, full Custom Post Type integration, and a standalone WordPress theme ZIP exporter.

Zero external license servers. Zero telemetry. Licensed under **GPL-2.0-or-later**.

---

## Core Capabilities

- **47 Native Elements** including layout primitives (`section`, `container`, `block`, `div`), typography, interactive widgets (`tabs-nested`, `accordion-nested`, `dropdown`, `toggle`, `offcanvas`, `back-to-top`), atomic form builder (`form` + 7 field elements), WordPress dynamic tags, and unbounded `custom-html` / `code` escape hatches.
- **Native MCP Server (27 JSON-RPC 2.0 Tools)** built directly into WordPress (`POST /wp-json/ragnamok/v1/mcp`) for pages, element-level patching (`get_element` / `update_element`), global styles, reusable components, templates, GSAP timelines, and theme export.
- **Bricks-Style Visual Inspector** with class-first styling (`#ID` vs `.class`), custom autocomplete class dropdown, right-click class actions (rename/duplicate/lock/delete), responsive breakpoints (plus custom breakpoint creator), unit selector, and Globe global variable picker.
- **Framer-Style Side-by-Side Hover & State Studio** comparing `Default`, `Hover`, `Focus`, and `Pressed` cards with forced pseudo-state previews, animated transition testing, and pure CSS output (`_pseudo` + `_transition`).
- **GSAP Motion Studio** with 58 built-in presets, ephemeral *select -> live preview -> save & apply* workflow, pinned timeline toolbar, live Canvas scrubber, per-field reset icons, and right-click step actions.
- **Global Styles Workspace** with color palettes, CSS variables (`:root`), global classes, theme styles, breakpoints, self-hosted fonts, and a lazy-loaded catalog of **1,961 Google Fonts**.
- **Reusable Components with Live Thumbnails** supporting `{{prop:key}}` bindings, `slot` children, master component inline editing, and portable JSON snippet copy/paste with ID remapping.
- **Full CPT Integration & Built-in SEO** for any public Custom Post Type, taxonomy, or custom field (`singular:{cpt}` / `archive:{cpt}` templates, Query Loops), plus native SEO/Open Graph/JSON-LD that yields automatically to Rank Math, Yoast, or SEOPress.
- **Standalone Theme Export** compiling pages, CPT templates, deduplicated `@layer` CSS, and on-demand JS into a standalone WordPress theme ZIP with no editor UI or MCP endpoints attached.

---

## Requirements

- **WordPress** 6.5+
- **PHP** 8.2+
- **Node.js** 20+ and **npm** (for building frontend assets)
- **Docker Compose** (optional, for the included local dev stack)

---

## Quick Start (Local Development)

### 1. Build Frontend Assets

```bash
npm install
npm run build
```

### 2. Start WordPress with Docker Compose (Optional)

```bash
docker compose up -d
chmod +x scripts/wp-setup.sh
./scripts/wp-setup.sh
```

Default local setup created by `scripts/wp-setup.sh`:
- URL: `http://localhost:8088`
- Username: `admin`
- Password: generated randomly at setup time and printed once (or set via `WP_ADMIN_PASSWORD`)

*(The included Docker Compose stack binds to `127.0.0.1:8088` only. Change credentials before exposing any instance outside localhost.)*

### 3. Open the Visual Builder

Log into WP Admin -> **Pages**, hover a page, and click **Edit with Ragnamok**, or visit:

```text
/?ragnamok=run&post_id=<POST_ID>
```

### 4. Starter Child Theme (Recommended)

A ready-to-use starter child theme is included at [`child-theme/ragnamok-builder-child/`](child-theme/ragnamok-builder-child/). Zip that folder and upload it via **Appearance -> Themes -> Add New -> Upload Theme** to safely add custom CSS, JavaScript, and PHP hooks without losing changes on parent theme updates.

---

## Connecting AI Agents via Native MCP

1. In WP Admin, go to **Ragnamok -> Settings** and configure your MCP Bearer token.
2. Point any Streamable HTTP MCP client directly to:

```text
POST https://example.com/wp-json/ragnamok/v1/mcp
Authorization: Bearer <YOUR_MCP_TOKEN>
```

3. For STDIO-only desktop MCP clients, use the zero-dependency bridge in `mcp-server/stdio-bridge.mjs`:

```json
{
  "mcpServers": {
    "ragnamok": {
      "command": "node",
      "args": ["/path/to/ragnamok-builder/mcp-server/stdio-bridge.mjs"],
      "env": {
        "RAGNAMOK_MCP_URL": "http://localhost:8088/wp-json/ragnamok/v1/mcp",
        "RAGNAMOK_MCP_TOKEN": "<YOUR_MCP_TOKEN>"
      }
    }
  }
}
```

See `.env.example` for optional local agent bridge variables (`mcp-server/agent-bridge.mjs`).

---

## Development & Verification Commands

```bash
npm run typecheck          # TypeScript strict typecheck (tsc --noEmit)
npm run test -- --run      # Vitest unit tests
npm run build              # Vite multi-entry production build -> dist/
```

PHP syntax check (with Docker):

```bash
docker compose exec -T wordpress sh -c 'find /var/www/html/wp-content/themes/ragnamok-builder -name "*.php" -not -path "*/vendor/*" -not -path "*/node_modules/*" -print0 | xargs -0 -n1 php -l'
```

---

## Architecture Overview

- `src/Php/` — Modular PHP 8.2+ backend (`Ragnamok\` PSR-4): `Core`, `Admin`, `Domain`, `Storage`, `Elements`, `Rendering`, `Rest`, `Styling`, `Mcp`, `Abilities`, `Components`, `Templates`, `Query`, `Forms`, `Motion`, `Seo`, `Exporter`, `WooCommerce`, `Cli`.
- `src/Editor/` — React 19 + TypeScript visual builder (`shared/`, `store/`, `shell/`, `controls/`).
- `src/Frontend/` — Lightweight on-demand vanilla TS runtimes (`interactive.ts`, `gsap-runtime.ts`).
- `src/Admin/` & `src/GlobalStyles/` — WP Admin settings & Global Styles Studio.
- `mcp-server/` — Zero-dependency STDIO-to-HTTP MCP bridge and optional local CLI agent bridge.
- `CODEBASE_MAP.md` — Full directory atlas, contracts, and structural change log.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md) before opening a pull request.

## Support

Ragnamok Builder is free and open-source (GPL-2.0-or-later). If it saves you time or a subscription, you can support ongoing development here:

[![Support on Ko-fi](https://img.shields.io/badge/Support%20on-Ko--fi-29ABE0?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/mohalfan)
[![Support on Trakteer](https://img.shields.io/badge/Support%20on-Trakteer-D62839?style=for-the-badge)](https://trakteer.id/mohalfan)

## License

[GPL-2.0-or-later](LICENSE)
