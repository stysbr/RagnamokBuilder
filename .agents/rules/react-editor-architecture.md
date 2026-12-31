---
description: React 19 + TypeScript strict editor architecture, Shell-Iframe bridge, Zustand store slices, and SRP rules.
---

# React + TypeScript Editor Architecture Rules

## 1. Standar TypeScript & React
- `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true` di `tsconfig.json`.
- **Dilarang `any`.** Gunakan `unknown` + type guard / Zod schema untuk data dari API atau `postMessage`.
- Komponen React wajib functional components kecil (target ≤ 150 baris, maks 250 baris).
- Pisahkan **Container/Smart Hooks** (`useElementSelection`, `useSavePage`, `useCanvasSync`) dari **Presentational UI Components**.

## 2. Arsitektur Dual-Context (Shell ↔ React Portal Iframe Canvas)
Visual builder merender shell dan live canvas dari entry Vite `src/Editor/shell/main.tsx` sambil berbagi tipe kontrak di `src/Editor/shared/`:
1. **`src/Editor/shell/`** — Topbar, Element Picker, Control Inspector, Structure Tree, Modals, Global Panels, serta **`LiveCanvas.tsx`** (iframe preview yang di-mount lewat React Portal dengan DOMPurify sanitization dan smart `selectedId` auto-scroll).
2. **`src/Editor/shared/`** — Tipe DTO (`ElementNode`, `ControlSchema`, `BreakpointConfig`, `BridgeMessage`), pure CSS generator client-side (`cssCompiler.ts` dengan `stripStyleCloseTags()`), `htmlSanitizer.ts`, dan validator.

**Aturan Bridge & Isolasi:**
- Kontrak pesan `BridgeMessage` terverifikasi di `src/Editor/shared/bridge.ts` tetap dipertahankan untuk komunikasi lintas frame di masa depan.
- **Single Source of Truth:** State halaman hanya dimiliki oleh Zustand store di `src/Editor/store/`; `LiveCanvas.tsx` hanya merender snapshot state dan meneruskan intent pengguna kembali ke store.
- **Boundary ESLint (`eslint.config.mjs`):** `src/Editor/` dilarang mengimpor dari `src/Admin/` atau `src/Frontend/`.

## 3. State Management (Zustand + Immer Slices — Anti-God Store)
Dilarang membuat satu file store raksasa. Slice aktual di `src/Editor/store/slices/`:
- `elementsSlice.ts` — CRUD & mutasi normalized tree (`elementsById`, `rootIds`).
- `componentsSlice.ts` — state dan aksi reusable components.
- `historySlice.ts` — undo/redo command stack berbasis snapshot.
- `styleActions.ts` — global classes, CSS variables, color palettes, theme styles.
- `treeActions.ts` — operasi hierarki (move, reorder, clone, delete subtree).

## 4. Aturan Control Library & Performa
- Setiap jenis kontrol Inspector (Spacing, Typography, Color, Border, Flex, Grid, Select, Media, Repeater, Code) adalah 1 folder/file mandiri di `src/Editor/controls/`.
- Gunakan selector granular di Zustand (`useEditorStore((s) => s.elementsById[id])`) agar edit satu elemen tidak memicu re-render seluruh Structure Tree.
- Structure Tree wajib siap virtualisasi untuk halaman dengan 500+ node.
- Semua aset styling editor pakai prefix `rgmx-ed-` agar tidak pernah bocor ke CSS canvas halaman.
