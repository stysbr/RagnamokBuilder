# Security Policy

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.

Instead, report vulnerabilities privately using **GitHub Security Advisories** (Repository -> **Security** -> **Report a vulnerability**), or contact the maintainers directly with:

- Affected file(s), endpoint, or MCP tool
- WordPress & PHP version
- Steps to reproduce or proof-of-concept
- Potential impact

We aim to acknowledge reports within 72 hours and ship a fix as quickly as possible.

## Security Model Overview

- `ABSPATH` direct-access guards across PHP theme and class files.
- Strict WordPress capability checks (`edit_post`, `edit_pages`, `manage_options`, `unfiltered_html`, `ragnamok_edit_global_styles`) across REST controllers and MCP auth (`McpAuthGuard`).
- Fail-closed HTML/SVG/CSS/shortcode sanitization in `SaveCoordinator`:
  - `svg` elements are always sanitized through `SvgSanitizer` (DOM allowlist, DTD/ENTITY rejection, external `url()` blocking).
  - `rich-text` fields are sanitized with `wp_kses_post()`.
  - Internal rendering keys (`_slotHtml`, `_renderHtmlId`) are stripped on save and only populated internally while rendering components.
  - Non-`unfiltered_html` callers (including Bearer-only MCP tokens by default unless `enable_mcp_unfiltered_html` is explicitly enabled) cannot inject raw HTML/CSS/JS/PHP/shortcodes.
- Client-side `DOMPurify` sanitization (`htmlSanitizer.ts`) before all `dangerouslySetInnerHTML` sinks, plus `sandbox="allow-same-origin"` (no `allow-scripts`) on editor preview iframes (`LiveCanvas`, `ComponentThumbnail`, `HoverStateStudio`).
- Fixed-point `</style>` loop stripping and `<` rejection in CSS values/variables across CSS compilers and inline `<style>` outputs.
- URL scheme obfuscation blocking (stripping ASCII control chars/whitespace) and `srcdoc` blocking in `HtmlAttributeBuilder`.
- Public form submission hardening: nonce verification, honeypot, post/form existence check, payload size/field caps, transient rate limiting, and `wp_safe_remote_post()` webhooks.
- Per-site cryptographic HMAC secret generation in `CodeSignatureGuard` (uses `AUTH_SALT` or a persistent random option).
- Fail-closed authentication (`RAGNAMOK_BRIDGE_TOKEN` required by default with `timingSafeEqual`), byte-length request cap (HTTP 413), and origin allowlisting in `mcp-server/agent-bridge.mjs`.
- Standalone theme ZIP exports default to published posts only and write cryptographically named archives under a guarded `uploads/ragnamok/exports/` directory.
