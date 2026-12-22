# AniShelf

Jadwal anime musiman, hitung mundur episode berikutnya, dan pelacak progress tontonan pribadi berbasis **AniList GraphQL API** (cepat & stabil tanpa perlu login).

## Fitur Utama

- **Musim Ini, Trending & Segera Tayang**: Filter cepat berdasarkan **Genre**, **Format** (*TV, Movie, OVA, ONA*), dan pengurutan (*Terpopuler / Skor Tertinggi / Sedang Ramai*).
- **Live Countdown Episode Berikutnya**: Kartu anime *ongoing* menampilkan hitung mundur tayang real-time (`Ep 13 · 2h 4j lagi`).
- **Profil Lengkap (`?id=...`)**: Poster HD, skor, studio, genre, tautan **Tonton Sumber Resmi** (*Crunchyroll, Netflix, YouTube/Muse, Bilibili*, dll. dengan kredit), trailer YouTube, dan terjemahan sinopsis otomatis ke Bahasa Indonesia (`ID / EN`) dengan cache lokal.
- **Rak Saya + Tracker `+1 Episode` + Backup JSON (`localStorage`)**: Filter status (*Sedang Nonton / Tamat / Rencana*), catat progress episode, dan ekspor/impor backup JSON.

## Stack

- React 19 + TypeScript + Vite 6 + Tailwind CSS v4
- AniList GraphQL API (`https://graphql.anilist.co`)
- Vitest

## Menjalankan Secara Lokal

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
```
