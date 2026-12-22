export type Locale = "id" | "en";

export interface AniCopy {
  tabSeason: string;
  tabTrending: string;
  tabAiring: string;
  tabShelf: string;
  searchPlaceholder: string;
  allGenres: string;
  allFormats: string;
  sortPopular: string;
  sortScore: string;
  sortTrending: string;
  reset: string;
  loading: string;
  errorFetch: string;
  retry: string;
  emptyResult: string;
  emptyShelf: string;
  allShelfStatuses: string;
  exportJson: string;
  importJson: string;
  importSuccess: string;
  back: string;
  copyLink: string;
  copied: string;
  addToShelf: string;
  removeFromShelf: string;
  statusWatching: string;
  statusCompleted: string;
  statusPlan: string;
  episodes: string;
  score: string;
  studio: string;
  formatLabel: string;
  nextEpisode: string;
  synopsis: string;
  translating: string;
  watchTrailer: string;
  watchOfficialTitle: string;
  creditLabel: string;
}

export const ANI_COPY: Record<Locale, AniCopy> = {
  id: {
    tabSeason: "Musim Ini",
    tabTrending: "Trending",
    tabAiring: "Segera Tayang",
    tabShelf: "Rak Saya",
    searchPlaceholder: "Cari anime (Frieren, Dandadan, One Piece)...",
    allGenres: "Semua Genre",
    allFormats: "Semua Format",
    sortPopular: "Terpopuler",
    sortScore: "Skor Tertinggi",
    sortTrending: "Sedang Ramai",
    reset: "Reset",
    loading: "Memuat katalog anime...",
    errorFetch: "Gagal mengambil data dari AniList API.",
    retry: "Coba lagi",
    emptyResult: "Anime tidak ditemukan untuk filter ini.",
    emptyShelf: "Rak tontonanmu masih kosong. Buka anime lalu klik Simpan ke Rak.",
    allShelfStatuses: "Semua",
    exportJson: "Backup JSON",
    importJson: "Impor JSON",
    importSuccess: "Backup Rak berhasil dimuat.",
    back: "Kembali",
    copyLink: "Salin Link",
    copied: "Tersalin",
    addToShelf: "Simpan ke Rak",
    removeFromShelf: "Hapus dari Rak",
    statusWatching: "Sedang Nonton",
    statusCompleted: "Tamat",
    statusPlan: "Rencana",
    episodes: "Episode",
    score: "Skor",
    studio: "Studio",
    formatLabel: "Format",
    nextEpisode: "Episode Berikutnya",
    synopsis: "Sinopsis",
    translating: "Menerjemahkan sinopsis...",
    watchTrailer: "Tonton Trailer",
    watchOfficialTitle: "Tonton Sumber Resmi",
    creditLabel: "Data & Kredit",
  },
  en: {
    tabSeason: "This Season",
    tabTrending: "Trending",
    tabAiring: "Airing Soon",
    tabShelf: "My Shelf",
    searchPlaceholder: "Search anime (Frieren, Dandadan, One Piece)...",
    allGenres: "All Genres",
    allFormats: "All Formats",
    sortPopular: "Most Popular",
    sortScore: "Highest Score",
    sortTrending: "Trending",
    reset: "Reset",
    loading: "Loading anime catalog...",
    errorFetch: "Failed to fetch data from AniList API.",
    retry: "Retry",
    emptyResult: "No anime matched your filters.",
    emptyShelf: "Your shelf is empty. Open any anime and click Save to Shelf.",
    allShelfStatuses: "All",
    exportJson: "Backup JSON",
    importJson: "Import JSON",
    importSuccess: "Shelf backup imported.",
    back: "Back",
    copyLink: "Copy Link",
    copied: "Copied",
    addToShelf: "Save to Shelf",
    removeFromShelf: "Remove from Shelf",
    statusWatching: "Watching",
    statusCompleted: "Completed",
    statusPlan: "Plan to Watch",
    episodes: "Episodes",
    score: "Score",
    studio: "Studio",
    formatLabel: "Format",
    nextEpisode: "Next Episode",
    synopsis: "Synopsis",
    translating: "Translating synopsis...",
    watchTrailer: "Watch Trailer",
    watchOfficialTitle: "Watch Officially",
    creditLabel: "Data & Credit",
  },
};
