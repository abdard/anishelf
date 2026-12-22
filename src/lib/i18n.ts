export type Locale = "id" | "en";

export interface AniCopy {
  tabSeason: string;
  tabSchedule: string;
  tabShelf: string;
  searchPlaceholder: string;
  loading: string;
  errorFetch: string;
  retry: string;
  emptyResult: string;
  emptyShelf: string;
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
  broadcast: string;
  synopsis: string;
  translating: string;
  watchTrailer: string;
  days: Record<string, string>;
}

export const ANI_COPY: Record<Locale, AniCopy> = {
  id: {
    tabSeason: "Musim Ini",
    tabSchedule: "Jadwal Tayang",
    tabShelf: "Rak Saya",
    searchPlaceholder: "Cari anime (mis. Frieren, Dandadan, One Piece)...",
    loading: "Memuat data anime...",
    errorFetch: "Gagal mengambil data dari Jikan API.",
    retry: "Coba lagi",
    emptyResult: "Anime tidak ditemukan.",
    emptyShelf: "Rak tontonanmu masih kosong. Buka anime mana saja lalu klik Simpan ke Rak.",
    back: "Kembali",
    copyLink: "Salin Link",
    copied: "Tersalin",
    addToShelf: "Simpan ke Rak",
    removeFromShelf: "Hapus dari Rak",
    statusWatching: "Sedang Nonton",
    statusCompleted: "Tamat",
    statusPlan: "Rencana",
    episodes: "Episode",
    score: "Skor MAL",
    studio: "Studio",
    broadcast: "Jadwal",
    synopsis: "Sinopsis",
    translating: "Menerjemahkan sinopsis...",
    watchTrailer: "Tonton Trailer",
    days: {
      monday: "Senin",
      tuesday: "Selasa",
      wednesday: "Rabu",
      thursday: "Kamis",
      friday: "Jumat",
      saturday: "Sabtu",
      sunday: "Minggu",
    },
  },
  en: {
    tabSeason: "This Season",
    tabSchedule: "Schedule",
    tabShelf: "My Shelf",
    searchPlaceholder: "Search anime (e.g. Frieren, Dandadan, One Piece)...",
    loading: "Loading anime catalog...",
    errorFetch: "Failed to fetch data from Jikan API.",
    retry: "Retry",
    emptyResult: "No anime found.",
    emptyShelf: "Your shelf is empty. Open any anime and click Save to Shelf.",
    back: "Back",
    copyLink: "Copy Link",
    copied: "Copied",
    addToShelf: "Save to Shelf",
    removeFromShelf: "Remove from Shelf",
    statusWatching: "Watching",
    statusCompleted: "Completed",
    statusPlan: "Plan to Watch",
    episodes: "Episodes",
    score: "MAL Score",
    studio: "Studio",
    broadcast: "Broadcast",
    synopsis: "Synopsis",
    translating: "Translating synopsis...",
    watchTrailer: "Watch Trailer",
    days: {
      monday: "Mon",
      tuesday: "Tue",
      wednesday: "Wed",
      thursday: "Thu",
      friday: "Fri",
      saturday: "Sat",
      sunday: "Sun",
    },
  },
};
