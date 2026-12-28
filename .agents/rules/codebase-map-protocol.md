---
description: Mandatory protocol for reading, verifying, and updating CODEBASE_MAP.md on every structural change.
---

# Codebase Map Maintenance Protocol

`CODEBASE_MAP.md` adalah **peta utama (single source of truth)** bagi semua agent untuk memahami arsitektur, lokasi file, dan kontrak antar modul tanpa membaca seluruh codebase secara membabi buta.

## 1. Kapan `CODEBASE_MAP.md` WAJIB Diperbarui
Agent **WAJIB** memperbarui `CODEBASE_MAP.md` pada giliran kerja (turn) yang sama setiap kali terjadi salah satu perubahan berikut:
1. **Menambah** file, folder, class PHP, React component/slice/control, atau modul frontend JS/CSS baru.
2. **Menghapus** file, folder, class, atau modul apa pun.
3. **Memindahkan atau mengganti nama** file/direktori/namespace.
4. **Mengubah status modul** (misal dari `[PLANNED F0]` menjadi `[ACTIVE]`).
5. **Menambah, mengubah, atau menghapus kontrak sistem**:
   - REST API endpoints (`/wp-json/ragnamox/v1/...`)
   - Database tables, CPTs, atau post meta keys (`_ragnamox_*`)
   - WordPress hooks/filters publik (`ragnamox_*`)
   - Vite build entrypoints

## 2. Aturan Kualitas Entri Peta
- Setiap baris modul wajib memuat: **Path**, **Status** (`[ACTIVE]`, `[WIP]`, `[PLANNED Fx]`), **Tanggung Jawab Tunggal (1 kalimat singkat)**, dan **Dependensi Utama**.
- Jaga agar tetap ringkas dan dapat dipindai cepat oleh agent (jangan tempel potongan kode panjang di `CODEBASE_MAP.md`).
- Setiap perubahan struktural wajib dicatat di bagian **Structural Change Log** di bagian paling bawah `CODEBASE_MAP.md` dengan format:
  `- YYYY-MM-DD | [ADD/MOVE/REMOVE/UPDATE] | path/file | alasan singkat`

## 3. Verifikasi Sebelum Menyelesaikan Tugas
Sebelum membalas user di akhir sesi coding, jalankan pengecekan cepat:
1. Apakah ada file baru / terhapus / dipindah yang belum tercermin di `CODEBASE_MAP.md`?
2. Apakah ada file yang melanggar batas ukuran SRP di `AGENTS.md`?
3. Apakah `PROGRESS.md` sudah diperbarui untuk handoff sesi berikutnya?
