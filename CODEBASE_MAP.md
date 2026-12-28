# CODEBASE_MAP.md — Ragnamox Builder Architecture & File Atlas

> **Important for contributors & agents:** This file is the primary architectural atlas for **Ragnamox Builder**.
> Update it whenever files, modules, REST endpoints, DB tables, CPTs, or important hooks are added, removed, moved, or renamed.

**Last Updated:** 2026-12-27  
**Status:** Pre-open-source security & readiness hardening complete (PHP 8.2+, WordPress 6.5+, React 19 + TypeScript + Vite)

---

## 1. High-Level Architecture & Dependency Direction

```mermaid
flowchart TB
    subgraph Root["WordPress Theme Entry (Thin Delegates Only)"]
        WP["style.css, functions.php, index/page/single/archive/search/404/header/footer/sidebar/comments.php"]
    end

    subgraph PHP["Backend PHP 8.2+ (src/Php/ -> Ragnamox\\)"]
        Core["Core/ (Kernel, Container, Capabilities, ThemeSetup, SystemInfo)"]
        Domain["Domain/ (ElementNode, IdGenerator, Normalizer, Validator)"]
        Storage["Storage/ (Repositories, SaveCoordinator, ContentOnlyGuard, DatabaseMigrator)"]
        Styling["Styling/ (ResponsiveCssCompiler, CssRuleBuilder, Variables, Classes, Fonts, SvgSanitizer)"]
        Elements["Elements/ (AbstractElement, ElementRegistry, CodeSignatureGuard, Catalog/)"]
        Rendering["Rendering/ (PageRenderer, ElementTreeRenderer, HtmlAttributeBuilder, TemplateDispatcher)"]
        Rest["Rest/ (RouteRegistrar, Thin REST Controllers under ragnamox/v1)"]
        Mcp["Mcp/ (McpAuthGuard, McpController, McpDispatcher, McpToolRegistry, Tools/)"]
        Admin["Admin/ (AdminMenuRegistrar, AdminPageRenderer, SettingsRepository/Sanitizer/Schema)"]
        Features["Abilities/ · Builder/ · Cli/ · Components/ · Converters/ · DynamicData/ · Exporter/ · Forms/ · Motion/ · Personality/ · Popups/ · Query/ · QueryFilters/ · Seo/ · Templates/ · WooCommerce/"]
    end

    subgraph TS["Frontend & Visual Builder (src/ -> Vite + TypeScript)"]
        Shared["Editor/shared/ (Types, API Client, CSS Compiler, htmlSanitizer, snippetV2, motionPresets)"]
        Store["Editor/store/ (Zustand + Immer Modular Slices)"]
        Shell["Editor/shell/ (BuilderLayout, LiveCanvas, Inspector, HoverStateStudio, MotionTimeline, Modals)"]
        Controls["Editor/controls/ (Schema & Property Control Modules)"]
        AdminUI["Admin/ & GlobalStyles/ (WP Admin Settings, Submissions, Tools, Global Styles Studio)"]
        FrontendJS["Frontend/ (On-demand Vanilla TS: interactive.ts, gsap-runtime.ts)"]
    end

    WP --> Core
    Core --> Rendering
    Core --> Rest
    Core --> Mcp
    Core --> Admin
    Rest --> Storage
    Rest --> Styling
    Mcp --> Storage
    Rendering --> Elements
    Rendering --> Styling
    Elements --> Domain
    Styling --> Domain
    Storage --> Domain
    Shell --> Store
    Shell --> Controls
    Store --> Shared
    Store <-->|"REST /wp-json/ragnamox/v1"| Rest
```

Dependency rule (no circular imports):
`Domain / Contracts / Schema` <- `Services / Compilers / Repositories` <- `Controllers / Renderers / Hooks / UI`.

---

## 2. Directory Atlas

### Root & Tooling
- `style.css`, `functions.php`, `index.php`, `page.php`, `single.php`, `archive.php`, `search.php`, `404.php`, `header.php`, `footer.php`, `sidebar.php`, `comments.php` — WordPress theme entry points delegating to `ThemeKernel` and `TemplateDispatcher`.
- `composer.json`, `phpstan.neon`, `phpunit.xml.dist` — PHP 8.2+ PSR-4 (`Ragnamox\`), PHPStan level config, and PHPUnit 11 config.
- `package.json`, `tsconfig.json`, `vite.config.ts` — Node/Vite multi-entry build, Vitest unit tests, React 19, Zustand, Immer, GSAP, Radix Icons, and DOMPurify.
- `docker-compose.yml` — Local WordPress 6.7 / PHP 8.3 + MariaDB 11.4 + WP-CLI dev stack (bound to `127.0.0.1:8088`).
- `.github/workflows/ci.yml` — Frontend typecheck/test/build, PHP 8.2/8.3 syntax lint, `composer validate --strict`, and PHPStan/PHPUnit quality job.
- `.github/workflows/release.yml` — Builds `dist/` and packages an installable `ragnamox-builder.zip` release artifact.
- `mcp-server/stdio-bridge.mjs` — Zero-dependency STDIO-to-HTTP MCP bridge (serialized request queue, 30s timeout, non-localhost HTTP Bearer warning).
- `mcp-server/agent-bridge.mjs` — Optional loopback CLI agent bridge (`127.0.0.1:4177`, fail-closed `RAGNAMOX_BRIDGE_TOKEN` auth with `timingSafeEqual`, byte-length cap HTTP 413, origin allowlist).
- `scripts/` — `wp-setup.sh` (random password or `WP_ADMIN_PASSWORD`).
- `LICENSE` — Canonical full GNU General Public License Version 2 text.

### Backend (`src/Php/`)
- **Core:** `ThemeKernel`, `ServiceContainer`, `ThemeSetup`, `CapabilityManager` (includes `canMutateStructure()` for Client Mode), `FrontendSettingsHooks`, `SystemInfoService`.
- **Domain:** `ElementNode`, `IdGenerator`, `ElementTreeNormalizer` (strips internal `_slotHtml` and `_renderHtmlId`), `ElementTreeValidator`.
- **Storage:** `DatabaseMigrator` (`ABSPATH` guarded), `PageContentRepository`, `PageRevisionRepository`, `PageSettingsRepository`, `ContentOnlyGuard` (Client Mode field allowlist incl. `href`), `SaveCoordinator` (fail-closed HTML/SVG/rich-text/shortcode/CSS sanitization, explicit MCP Bearer context, `prepareComponentElements()`, code signing).
- **Styling:** `CssRuleBuilder` (`stripStyleCloseTags()` fixed-point loop & `sanitizeCssValue()`), `ResponsiveCssCompiler` (sanitized selectors & fixed-point strip), `CssVariableManager`, `GlobalClassRepository` (`sanitize_html_class` on `save()`), `ColorPaletteRepository`, `BreakpointRegistry`, `CustomFontStore`, `DerivedCssCacheStore`, `ThemeStyleEngine`, `VariableRenamePropagator`, `FrontendStyleEnqueuer`, `SvgSanitizer` (blocks `<!DOCTYPE`/`<!ENTITY`, external `url()`, obfuscated schemes).
- **Elements:** `AbstractElement`, `ElementRegistry`, `ElementCatalogBootstrap`, `CodeSignatureGuard` (uses `AUTH_SALT` or persistent random option secret), plus 47 native elements under `Catalog/` (`SlotElement` gates `_slotHtml` via `ComponentElement::isRendering()`; `ShortcodeElement` honors `_shortcodeRestricted`; `CodeElement` loop-strips `</style>` and `</script>`; `FormElement` reads `ElementTreeRenderer::currentOwnerPostId()`).
- **Rendering:** `TemplateDispatcher`, `PageRenderer` (uses `renderForPost()`), `ElementTreeRenderer` (tracks owning post ID), `ElementConditionEvaluator`, `HtmlAttributeBuilder` (strips ASCII control chars/whitespace before URL scheme checks, blocks `srcdoc`, validates `poster`/`data`/`background`/`srcset`).
- **REST (`src/Php/Rest/`):** `BaseController`, `RestRouteRegistrar`, `SettingsController`, `PageContentController`, `PageSettingsController`, `PageSwitcherController`, `ElementsController`, `ComponentsController` (uses `prepareComponentElements()` + Client Mode guard), `StylesController`, `MotionController`, `PersonalityController` (`POST /ragnamox/v1/personality/jokes/refresh`, nonce + `CAP_USE_BUILDER`, returns `403` in Client Mode), `BuilderToolsController` (preserves status on template update, returns sanitized revision elements), `ExportController`, `SubmissionsController` (`esc_like()` + whitespace-safe CSV formula guard), `AdminToolsController` (`esc_like()` + guarded `wp_count_posts()`).
- **MCP (`src/Php/Mcp/`):** `McpAuthGuard` (sets explicit MCP Bearer context), `McpController` (resets Bearer context in `finally`), `McpDispatcher` (hides raw internal exception messages), `McpToolRegistry`, `Tools/PageTools` (allowlists `post_type`/`status` on `create_page`), `Tools/StyleTools`, `Tools/WorkflowTools` (routes `upsert_component` through `prepareComponentElements()`).
- **Abilities, Builder, Admin:** `PageAbilities`, `StyleAbilities`, `TemplateAbilities` (verifies `ragnamox_template` post type before update), `BuilderBootstrap` (`ABSPATH` guarded, `edit_post` check in `addRowAction()`), `AdminMenuRegistrar` (creates default `Home` as `draft`, aligns `Global Styles` to `CAP_EDIT_GLOBAL_STYLES`), `AdminPageRenderer` (restricts `systemInfo`/`submissions_count` to `manage_options`), `GlobalStylesPageRenderer`, `SettingsRepository`, `SettingsSanitizer`, `SettingsSchema`.
- **Exporter & Converters:** `PackageExporter`, `PackageImporter` (allowlists `post_type`, sanitizes components, `wp_slash()` on `template_conditions`), `StandaloneThemeCompiler` (`ABSPATH` guarded, defaults to `['publish']`, random archive filename in guarded `uploads/ragnamox/exports/`), `DynamicTemplatePhpCompiler` (fails closed on `preg_replace` null), `ThemeZipAssetWriter`, `HtmlToRagnamoxConverter` (`LIBXML_NONET`, sanitizes `svg`/`href`).
- **Personality (`src/Php/Personality/`):** `JokeCacheService` (transient `ragnamox_jokes_v1` 12h TTL, 30m offline backoff, 60s refresh lock, `wp_safe_remote_get()` 2.5s timeout, 8 classic dev fallbacks, bypassed in Client Mode), `CopyProvider` (dual-tone PHP copy helper).
- **Forms, Motion, Popups, Query, SEO, Templates, WooCommerce, CLI:** `FormSubmissionHandler` (validates post/form existence, caps field count/payload size, uses `wp_safe_remote_post()`), `SubmissionTableSchema`, `GsapAssetEnqueuer`, `GsapConfigSerializer`, `TimelineRepository`, `PopupRenderer`, `QueryLoopEngine`, `FilterIndexSchema`, `SeoHeadRenderer`, `TemplatePostType`, `TemplateResolver`, `TemplateConditionEvaluator`, `WooBootstrap`, `WooCatalogBootstrap`, `WooCommerce/Elements/*` (`WooProductsElement` caps `limit` to `1..100`, `columns` to `1..12`), `RagnamoxCliCommand`.

### Frontend (`src/`)
- **`src/Editor/shared/`:** `apiClient.ts`, `bridge.ts`, `clientEditable.ts`, `component.ts`, `cpt.ts`, `cssCompiler.ts`, `dnd.ts`, `element.ts`, `elementDefaults.ts` (aligned `offcanvas` `Toggle (Close)` interaction schema), `googleFonts.ts`, `gsapPlayer.ts`, `hoverPresets.ts`, `htmlSanitizer.ts` (`DOMPurify` HTML/SVG sanitizers + fixed-point `stripStyleCloseTags`), `motion.ts`, `motionPresets.ts` (**58** presets), `motionPreviewBus.ts`, `pageSettings.ts`, `personality/{copy.ts,roasts.ts}` (dual-tone microcopy, 1×/session UX roasts, save-joke cadence, Light Mode prank copy), `snippet.ts`, `snippetV2.ts` (deep sanitization of bundled components, `php_signature`, short tags, `_backgroundImage`, embedded JS detection), `style.ts`, `styleTarget.ts`.
- **`src/Editor/store/`:** `useEditorStore.ts`, `storeTypes.ts`, `slices/{componentsSlice,elementsSlice,historySlice,styleActions,treeActions}.ts`.
- **`src/Editor/shell/`:** `BuilderLayout.tsx` (safe history guard reset, personality roasts & lazy joke refresh), `LightModePrankButton.tsx` (escalating Light Mode prank toggle, hidden in Client Mode), `LiveCanvas.tsx` (interactive React portal canvas with DOMPurify-sanitized raw HTML/SVG; unsandboxed for WebKit/Safari event dispatch), `CanvasPreviewNode.tsx` (sanitized HTML + `stripStyleCloseTags`), `CanvasLeafRenderer.tsx` (sanitized `svg` + `rich-text`), `ComponentThumbnail.tsx` (`sandbox="allow-same-origin"`, sanitized HTML, cycle guard), `HoverStateStudio.tsx` (`sandbox="allow-same-origin"`, sanitized HTML, cycle guard), `ExportLibraryModal.tsx` (state sync on reopen), `AgentPromptBox.tsx` (clipboard error handling, debounced `/health` only on token change), `Inspector.tsx`, `StructureTree.tsx`, `ClassStateBar.tsx`, `MotionTimeline/*`, modals & panels.
- **`src/Editor/controls/`:** Universal property, spacing, layout, grid, typography, background, border/shadow, motion, query loop, conditions, dynamic data, and custom attribute controls.
- **`src/Admin/`:** `AdminApp.tsx`, `DashboardPage.tsx`, `SubmissionsPage.tsx` (250ms search debounce + `Escape` modal close), `ToolsPage.tsx`, `ExportImportSection.tsx` (valid package JSON placeholder), `McpTokenSection.tsx`.
- **`src/GlobalStyles/`:** `GlobalStylesApp.tsx`, `VariablesSection.tsx`, `PalettesSection.tsx`, `ClassesSection.tsx`, `ThemeBreakpointsSection.tsx`, `FontsSection.tsx`, `StyleGuidePreview.tsx`.
- **`src/Frontend/`:** `interactive.ts` (idempotent `dataset.rgmx*Bound` flags, module-level `keydown` guard, `CSS.escape()` on `panel.id`), `gsap-runtime.ts`.

### Tests (`tests/`)
- `tests/Editor/` — 14 Vitest suites (`apiClient`, `clientEditable`, `component`, `cssCompiler`, `dnd`, `editorStore`, `elementContext`, `elementDefaults`, `googleFonts`, `motionTimeline`, `personality`, `snippet`, `snippetV2`, `styleTarget`).
- `tests/Php/Unit/` — `ElementTreeTest.php`, `ServiceContainerTest.php` (requires PHPUnit 11 / `composer install`).

---

## 3. Verification Summary

- `npm run typecheck` — TypeScript strict check
- `npm run test -- --run` — Vitest unit tests
- `npm run build` — Vite multi-entry production build -> `dist/`
- `php -l` — Syntax validation across all PHP files (via Docker container)
- `composer validate --strict` — Composer manifest check
