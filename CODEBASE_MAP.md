# CODEBASE_MAP.md — Ragnamox Builder Architecture & File Atlas

> **Important for contributors & agents:** This file is the primary architectural atlas for **Ragnamox Builder**.
> Update it whenever files, modules, REST endpoints, DB tables, CPTs, or important hooks are added, removed, moved, or renamed.

**Last Updated:** 2027-01-01  
**Status:** Phase 1–3 deterministic guardrails active (ESLint Flat Config, PHPStan Level 8 + baseline, PHPUnit bootstrap, PHP↔TS contract parity, `CODEBASE_MAP.md` auto-guard)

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
- `composer.json`, `composer.lock`, `phpstan.neon`, `phpstan-bootstrap.php`, `phpstan-baseline.neon`, `phpunit.xml.dist` — PHP 8.2+ PSR-4 (`Ragnamox\`), PHPStan Level 8 (`phpstan-wordpress`, `phpstan-strict-rules`, `spaze/phpstan-disallowed-calls`, baseline for legacy debt), and PHPUnit 11 config.
- `package.json`, `tsconfig.json`, `vite.config.ts`, `eslint.config.mjs` — Node/Vite multi-entry build, ESLint Flat Config (`exhaustive-deps`, SRP line warnings, boundary imports, `fetch`/timer guards), Vitest unit & parity tests, React 19, `@assistant-ui/react`, Zustand, Immer, GSAP, Radix Icons, and DOMPurify.
- `child-theme/` — Starter `ragnamox-builder-child` theme.
- `scripts/` — `wp-setup.sh` (random password or `WP_ADMIN_PASSWORD`), `check-codebase-map.mjs` (zero-dependency `CODEBASE_MAP.md` drift guard).
- `LICENSE` — Canonical full GNU General Public License Version 2 text.

### Backend (`src/Php/`)
- **Core:** `ThemeKernel`, `ServiceContainer`, `ThemeSetup`, `CapabilityManager` (includes `canMutateStructure()` for Client Mode), `FrontendSettingsHooks`, `SystemInfoService`.
- **Domain:** `ElementNode`, `IdGenerator`, `ElementTreeNormalizer` (strips internal `_slotHtml` and `_renderHtmlId`), `ElementTreeValidator`.
- **Storage:** `DatabaseMigrator` (`ABSPATH` guarded), `PageContentRepository`, `PageRevisionRepository`, `PageSettingsRepository`, `ContentOnlyGuard` (Client Mode field allowlist incl. `href`), `SaveCoordinator` (fail-closed HTML/SVG/rich-text/shortcode/CSS sanitization, explicit MCP Bearer context, `prepareComponentElements()`, code signing).
- **Styling:** `CssRuleBuilder` (`stripStyleCloseTags()` fixed-point loop & `sanitizeCssValue()`), `ResponsiveCssCompiler` (sanitized selectors & fixed-point strip), `CssVariableManager`, `GlobalClassRepository` (`sanitize_html_class` on `save()`), `ColorPaletteRepository`, `BreakpointRegistry`, `CustomFontStore`, `DerivedCssCacheStore`, `ThemeStyleEngine`, `VariableRenamePropagator`, `FrontendStyleEnqueuer`, `SvgSanitizer` (blocks `<!DOCTYPE`/`<!ENTITY`, external `url()`, obfuscated schemes).
- **Elements:** `AbstractElement`, `ElementRegistry`, `ElementCatalogBootstrap`, `CodeSignatureGuard` (uses `AUTH_SALT` or persistent random option secret), plus 47 native elements under `Catalog/` (`SlotElement` gates `_slotHtml` via `ComponentElement::isRendering()`; `ShortcodeElement` honors `_shortcodeRestricted`; `CodeElement` loop-strips `</style>` and `</script>`; `FormElement` reads `ElementTreeRenderer::currentOwnerPostId()`).
- **Rendering:** `TemplateDispatcher`, `PageRenderer` (uses `renderForPost()`), `ElementTreeRenderer` (tracks owning post ID), `ElementConditionEvaluator`, `HtmlAttributeBuilder` (strips ASCII control chars/whitespace before URL scheme checks, blocks `srcdoc`, validates `poster`/`data`/`background`/`srcset`).
- **REST (`src/Php/Rest/`):** `BaseController`, `RestRouteRegistrar`, `SettingsController`, `PageContentController`, `PageSettingsController`, `PageSwitcherController`, `ElementsController`, `ComponentsController` (uses `prepareComponentElements()` + Client Mode guard), `StylesController`, `MotionController`, `AiChatController` (`/ai/status`, `/ai/test`, `/ai/chat` OpenAI-compatible proxy executing native MCP tools with native-first/`_cssCustom` system rules), `PersonalityController` (`POST /ragnamox/v1/personality/jokes/refresh`, nonce + `CAP_USE_BUILDER`, returns `403` in Client Mode), `BuilderToolsController` (preserves status on template update, returns sanitized revision elements), `ExportController`, `SubmissionsController` (`esc_like()` + whitespace-safe CSV formula guard), `AdminToolsController` (`esc_like()` + guarded `wp_count_posts()`).
- **MCP (`src/Php/Mcp/`):** `McpAuthGuard` (sets explicit MCP Bearer context), `McpController` (resets Bearer context in `finally`), `McpDispatcher` (hides raw internal exception messages), `McpToolRegistry`, `Tools/PageTools.php` (11 tools; native-first + `_cssCustom` guidance; allowlists `post_type`/`status` on `create_page`), `Tools/StyleTools.php` (7 tools), `Tools/WorkflowTools.php` (9 tools; routes `upsert_component` through `prepareComponentElements()`).
- **Abilities, Builder, Admin:** `PageAbilities`, `StyleAbilities`, `TemplateAbilities` (verifies `ragnamox_template` post type before update), `BuilderBootstrap` (`ABSPATH` guarded, `edit_post` check in `addRowAction()`, passes `aiConfigured`/`aiProvider`/`aiModel`), `AdminMenuRegistrar` (creates default `Home` as `draft`, aligns `Global Styles` to `CAP_EDIT_GLOBAL_STYLES`), `AdminPageRenderer` (restricts `systemInfo`/`submissions_count` to `manage_options`), `GlobalStylesPageRenderer`, `SecretCipher.php` (libsodium/AES-256-GCM BYOK encryption + SSRF URL guard), `SettingsRepository`, `SettingsSanitizer`, `SettingsSchema`.
- **Exporter & Converters:** `PackageExporter`, `PackageImporter` (allowlists `post_type`, sanitizes components, `wp_slash()` on `template_conditions`), `StandaloneThemeCompiler` (`ABSPATH` guarded, defaults to `['publish']`, random archive filename in guarded `uploads/ragnamox/exports/`), `DynamicTemplatePhpCompiler` (orchestrator; neutralizes raw PHP tags before token swap), `HtmlAttrContextScanner` (HTML/attr/URL context scanner), `DynamicTagPhpEmitter` (context-escaped dynamic tag PHP compiler), `DynamicLoopPhpCompiler` (`WP_Query` loop & post-meta PHP compiler), `ThemeZipAssetWriter`, `HtmlToRagnamoxConverter` (`LIBXML_NONET`, sanitizes `svg`/`href`).
- **Personality (`src/Php/Personality/`):** `JokeCacheService` (transient `ragnamox_jokes_v1` 12h TTL, 30m offline backoff, 60s refresh lock, `wp_safe_remote_get()` 2.5s timeout, 8 classic dev fallbacks, bypassed in Client Mode), `CopyProvider` (dual-tone PHP copy helper).
- **Forms, Motion, Popups, Query, SEO, Templates, WooCommerce, CLI:** `FormSubmissionHandler` (validates post/form existence, caps field count/payload size, uses `wp_safe_remote_post()`), `SubmissionTableSchema`, `GsapAssetEnqueuer`, `GsapConfigSerializer`, `TimelineRepository`, `PopupRenderer`, `QueryLoopEngine`, `FilterIndexSchema`, `SeoHeadRenderer`, `TemplatePostType`, `TemplateResolver`, `TemplateConditionEvaluator`, `WooBootstrap`, `WooCatalogBootstrap`, `WooCommerce/Elements/*` (`WooProductsElement` caps `limit` to `1..100`, `columns` to `1..12`), `RagnamoxCliCommand`.

### Frontend (`src/`)
- **`src/Editor/shared/`:** `apiClient.ts`, `bridge.ts`, `clientEditable.ts`, `component.ts`, `cpt.ts`, `cssCompiler.ts`, `dnd.ts`, `element.ts`, `elementDefaults.ts` (aligned `offcanvas` `Toggle (Close)` interaction schema), `googleFonts.ts`, `gsapPlayer.ts`, `hoverPresets.ts`, `htmlSanitizer.ts` (`DOMPurify` HTML/SVG sanitizers + fixed-point `stripStyleCloseTags`), `motion.ts`, `motionPresets.ts` (**58** presets), `motionPreviewBus.ts`, `pageSettings.ts`, `personality/{copy.ts,roasts.ts}` (dual-tone microcopy, 1×/session UX roasts, save-joke cadence, Light Mode prank copy), `snippet.ts`, `snippetV2.ts` (deep sanitization of bundled components, `php_signature`, short tags, `_backgroundImage`, embedded JS detection), `style.ts`, `styleTarget.ts`.
- **`src/Editor/store/`:** `useEditorStore.ts`, `storeTypes.ts`, `slices/{componentsSlice,elementsSlice,historySlice,styleActions,treeActions}.ts`.
- **`src/Editor/shell/`:** `main.tsx`, `BuilderLayout.tsx`, `BuilderBanners.tsx`, `ExitConfirmModal.tsx`, `Topbar.tsx`, `ClientTopbar.tsx`, `ClientPopover.tsx`, `ClientContentDrawer.tsx`, `LightModePrankButton.tsx`, `LiveCanvas.tsx` (React portal iframe canvas + smart `selectedId` auto-scroll), `CanvasContextMenu.tsx`, `CanvasPreviewNode.tsx`, `CanvasLeafRenderer.tsx`, `ComponentThumbnail.tsx`, `ComponentsPanel.tsx`, `HoverStateStudio.tsx`, `HoverTooltip.tsx`, `GlobalStylesWorkspace.tsx`, `ElementIcon.tsx`, `ElementPicker.tsx`, `EditorIcons.tsx`, `RagnamoxLogo.tsx`, `PanelErrorBoundary.tsx`, `CommandPalette.tsx`, `PageSwitcher.tsx`, `PageSettingsModal.tsx`, `RevisionsModal.tsx`, `TemplatesManagerModal.tsx`, `HtmlImporterModal.tsx`, `ExportLibraryModal.tsx`, `Inspector.tsx`, `StructureTree.tsx`, `ClassStateBar.tsx`, `AgentPromptBox.tsx`, `AiChatPanel.tsx` (`@assistant-ui/react` live chat), `aiActivityHighlight.ts` (lightweight iframe ghost cursor + emerald pulse), `useCanvasMotionPreview.ts`, `MotionTimeline/`, `hooks/` (`useBuilderToast.ts`, `useBuilderPersonality.ts`, `useBuilderSaveWorkflow.ts`, `useBuilderPanelLayout.ts`, `useBuilderShortcuts.ts`, `useBuilderExitGuard.ts`).
- **`src/Editor/controls/`:** Universal property, spacing, layout, grid, typography, background, border/shadow, motion, query loop, conditions, dynamic data, and custom attribute controls.
- **`src/Admin/`:** `main.tsx`, `types.ts`, `AdminApp.tsx`, `DashboardPage.tsx`, `SubmissionsPage.tsx` (250ms search debounce + `Escape` modal close), `ToolsPage.tsx`, `ExportImportSection.tsx`, `AiGatewaySection.tsx` (BYOK OpenAI-compatible presets + test connection), `McpTokenSection.tsx` (Streamable HTTP `rgmx-mcp` config & one-click Install Prompt).
- **`src/GlobalStyles/`:** `main.tsx`, `GlobalStylesApp.tsx`, `VariablesSection.tsx`, `PalettesSection.tsx`, `ClassesSection.tsx`, `ThemeBreakpointsSection.tsx`, `FontsSection.tsx`, `StyleGuidePreview.tsx`.
- **`src/Frontend/`:** `interactive.ts` (idempotent `dataset.rgmx*Bound` flags, module-level `keydown` guard, `CSS.escape()` on `panel.id`), `gsap-runtime.ts`.

### Tests (`tests/`)
- `tests/Editor/` — 15 Vitest suites (`apiClient`, `clientEditable`, `component`, `contractParity`, `cssCompiler`, `dnd`, `editorStore`, `elementContext`, `elementDefaults`, `googleFonts`, `motionTimeline`, `personality`, `snippet`, `snippetV2`, `styleTarget`).
- `tests/Php/` — `bootstrap.php` (defines `ABSPATH` for standalone CLI runs) + `Unit/ElementTreeTest.php`, `Unit/ServiceContainerTest.php` (PHPUnit 11).

---

## 3. Verification Summary

- `npm run lint` — ESLint Flat Config (`eslint.config.mjs`)
- `npm run typecheck` — TypeScript strict check
- `npm run test -- --run` — Vitest unit & PHP↔TS contract parity tests
- `npm run check:map` — `CODEBASE_MAP.md` drift guard (`scripts/check-codebase-map.mjs`)
- `npm run build` — Vite multi-entry production build -> `dist/`
- `php -l` — Syntax validation across all PHP files (via Docker container)
- `vendor/bin/phpstan analyse` — PHPStan Level 8 (`strict-rules`, `disallowed-calls`, baseline)
- `vendor/bin/phpunit` — PHPUnit 11 unit tests (`tests/Php/bootstrap.php`)
- `composer validate --strict` — Composer manifest check
