---
description: React 19 + TypeScript strict editor architecture, Shell-Iframe bridge, Zustand store slices, and SRP rules.
---

# React + TypeScript Editor Architecture Rules

## 1. Standar TypeScript & React
- `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true` di `tsconfig.json`.
- **Dilarang `any`.** Gunakan `unknown` + type guard / Zod schema untuk data dari API atau `postMessage`.
- Komponen React wajib functional components kecil (target ≤ 150 baris, maks 250 baris).
- Pisahkan **Container/Smart Hooks** (`useElementSelection`, `useSavePage`, `useCanvasSync`) dari **Presentational UI Components**.

## 2. Arsitektur Dual-Context (Shell ↔ Iframe Canvas)
Visual builder berjalan dalam dua entry Vite yang terpisah namun berbagi tipe kontrak:
1. **`src/Editor/shell/`** — Topbar, Element Picker, Control Inspector, Structure Tree, Modals, Global Panels.
2. **`src/Editor/canvas/`** — Runtime tipis di dalam `<iframe>` preview untuk live DOM rendering, hover/selection overlay, drag-and-drop dropzones, inline text edit, dan live `<style>` injection.
3. **`src/Editor/shared/`** — Tipe DTO (`ElementNode`, `ControlSchema`, `BreakpointConfig`, `BridgeMessage`), pure CSS generator client-side, dan validator.

**Aturan Bridge:**
- Komunikasi Shell ↔ Iframe wajib lewat tipe union terverifikasi (`BridgeMessage`) dengan validasi `event.origin` ketat.
- **Single Source of Truth:** State halaman hanya dimiliki oleh Zustand store di Shell; Canvas hanya menerima state snapshot/patch dan mengirimkan intent/event pengguna kembali ke Shell.

## 3. State Management (Zustand + Immer Slices — Anti-God Store)
Dilarang membuat satu file store raksasa. Pecah store menjadi slice independen di `src/Editor/store/slices/`:
- `elementsSlice.ts` — CRUD & mutasi normalized tree (`byId: Record<string, ElementNode>`, `rootIds: string[]`).
- `selectionSlice.ts` — active element ID, hovered ID, multi-select, active class ID.
- `uiSlice.ts` — active breakpoint, panel visibility, active inspector tab, modal state, preview mode.
- `historySlice.ts` — undo/redo command stack berbasis patch/snapshot.
- `stylesSlice.ts` — global classes, CSS variables, color palettes, theme styles.
- `persistenceSlice.ts` — dirty flag, saving state, draft status, last synced timestamp.

## 4. Aturan Control Library & Performa
- Setiap jenis kontrol Inspector (Spacing, Typography, Color, Border, Flex, Grid, Select, Media, Repeater, Code) adalah 1 folder/file mandiri di `src/Editor/controls/`.
- Gunakan selector granular di Zustand (`useEditorStore((s) => s.elementsById[id])`) agar edit satu elemen tidak memicu re-render seluruh Structure Tree.
- Structure Tree wajib siap virtualisasi untuk halaman dengan 500+ node.
- Semua aset styling editor pakai prefix `rgmx-ed-` agar tidak pernah bocor ke CSS canvas halaman.
