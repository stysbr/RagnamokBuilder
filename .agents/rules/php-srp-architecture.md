---
description: PHP 8.1+ SRP, Anti-God-Object, WordPress hook isolation, and security rules for Ragnamok Builder backend.
---

# PHP & WordPress SRP Architecture Rules

## 1. Standar Bahasa & Struktur
- Wajib `declare(strict_types=1);` di baris pertama setiap file PHP dalam `src/Php/`.
- Satu file = tepat **satu** class, interface, trait, atau enum (PSR-4 ketat).
- Gunakan `final class` secara default kecuali class memang dirancang untuk pewarisan (misal `AbstractElement`, `AbstractDynamicProvider`).
- Gunakan typed properties, parameter types, return types, dan PHP 8.1+ `readonly` / `enum` untuk konstanta domain (seperti `TemplateType`, `BreakpointMode`, `CssOutputMode`).

## 2. Pola Dekomposisi Anti-God Object
Saat membangun fitur besar, selalu pecah sesuai batas tanggung jawab berikut:

| Domain | Pecah Menjadi Class Kecil (SRP) |
|---|---|
| **Bootstrap Tema** | `ThemeKernel` (orchestrator tipis), `ServiceContainer` (DI ringan), `ThemeSetup`, `AssetEnqueuer`, `TemplateDispatcher` |
| **Page Data** | `ElementNode` (DTO), `ElementTreeValidator`, `ElementTreeNormalizer`, `PageContentRepository`, `SaveCoordinator`, `RevisionSyncService` |
| **CSS Engine** | `CssRuleBuilder`, `ResponsiveMediaQueryCompiler`, `GlobalClassCssCompiler`, `ThemeStyleCssCompiler`, `DerivedCssCacheStore`, `CssLayerFormatter` |
| **Elements** | `AbstractElement`, `ElementRegistry`, `ElementAssetCollector`, `ElementRenderer`, dan **1 file = 1 elemen** (`SectionElement.php`, `HeadingElement.php`, dst.) |
| **REST API** | `RestRouteRegistrar` + 1 controller kecil per resource (`PageContentController`, `GlobalClassController`, `TemplateController`, `MediaController`) |
| **Admin** | `AdminMenuRegistrar`, `SettingsSchema`, `SettingsSanitizer`, `SettingsRepository`, `AdminPageRenderer` |

## 3. Aturan Isolasi WordPress
- Jangan memanggil `add_action()` / `add_filter()` di dalam `__construct()`. Sediakan metode eksplisit `register(): void` atau pisahkan ke `HookRegistrar`.
- Pisahkan fungsi pure (bisa diuji dengan PHPUnit tanpa WordPress ter-boot penuh) dari adapter WordPress (`Repository`, `AssetEnqueuer`, `Controller`).
- Template file WordPress di root tema (`index.php`, `page.php`, `single.php`, `header.php`, `footer.php`, dll.) maksimal **20 baris** — tugasnya hanya meneruskan ke `TemplateDispatcher`.

## 4. Checklist Keamanan Backend
- Cek `permission_callback` eksplisit di setiap `register_rest_route()` (dilarang `__return_true` untuk endpoint mutasi atau data privat).
- Sanitasi semua input saat masuk (`sanitize_text_field`, `absint`, schema validator), escape semua output saat keluar.
- Jangan pernah gunakan `unserialize()` pada input pengguna; simpan struktur dalam JSON atau array WP meta tervalidasi.
- Seluruh file CSS cache di `uploads/ragnamok/css/` harus menghindari path traversal (validasi slug/post ID ketat dengan `absint` / regex aman).
