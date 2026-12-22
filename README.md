# AniShelf

Jadwal anime musiman dan pelacak progress episode pribadi berbasis [Jikan API v4](https://jikan.moe/) (MyAnimeList) tanpa perlu login.

## Fitur Utama

- **Musim Ini & Jadwal Harian**: Lihat daftar anime yang sedang tayang musim ini, filter jadwal rilis harian (Senin–Minggu), dan pencarian katalog langsung.
- **Profil Lengkap (`?id=...`)**: Poster HD, skor MAL, studio, genre, jadwal tayang, tautan trailer YouTube, serta terjemahan sinopsis otomatis ke Bahasa Indonesia (`ID / EN`) dengan cache lokal.
- **Rak Tontonan & Tracker `+1 Episode` (`localStorage`)**: Simpan anime (*Sedang Nonton / Tamat / Rencana*) dan perbarui progress episode langsung dari rak atau halaman detail.
- **Tahan Rate Limit**: Dilengkapi *debounce*, *in-memory cache*, dan *auto-retry* untuk status `429` dari Jikan API.

## Stack

- React 19 + TypeScript + Vite 6 + Tailwind CSS v4
- Jikan API v4
- Vitest

## Menjalankan Secara Lokal

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
```
