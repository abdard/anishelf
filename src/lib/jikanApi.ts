const JIKAN_BASE = "https://api.jikan.moe/v4";

export type ScheduleDay =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface AnimeItem {
  malId: number;
  title: string;
  titleJapanese: string;
  image: string;
  score: number | null;
  episodes: number | null;
  status: string;
  season: string;
  year: number | null;
  type: string;
  synopsis: string;
  studios: string[];
  genres: string[];
  trailerUrl: string;
  broadcast: string;
}

interface RawJikanAnime {
  mal_id: number;
  title?: string;
  title_japanese?: string;
  images?: {
    webp?: { large_image_url?: string; image_url?: string };
    jpg?: { large_image_url?: string; image_url?: string };
  };
  score?: number | null;
  episodes?: number | null;
  status?: string;
  season?: string;
  year?: number | null;
  type?: string;
  synopsis?: string;
  studios?: Array<{ name?: string }>;
  genres?: Array<{ name?: string }>;
  trailer?: { url?: string | null };
  broadcast?: { string?: string | null };
}

const listCache = new Map<string, AnimeItem[]>();
const detailCache = new Map<number, AnimeItem>();

function normalizeAnime(raw: RawJikanAnime): AnimeItem {
  return {
    malId: raw.mal_id,
    title: raw.title ?? "Untitled",
    titleJapanese: raw.title_japanese ?? "",
    image:
      raw.images?.webp?.large_image_url ??
      raw.images?.jpg?.large_image_url ??
      raw.images?.jpg?.image_url ??
      "",
    score: typeof raw.score === "number" ? raw.score : null,
    episodes: typeof raw.episodes === "number" ? raw.episodes : null,
    status: raw.status ?? "",
    season: raw.season ?? "",
    year: typeof raw.year === "number" ? raw.year : null,
    type: raw.type ?? "TV",
    synopsis: (raw.synopsis ?? "").replace(/\s*\[Written by MAL Rewrite\]\s*/g, "").trim(),
    studios: (raw.studios ?? [])
      .map((s) => s.name)
      .filter((v): v is string => Boolean(v)),
    genres: (raw.genres ?? [])
      .map((g) => g.name)
      .filter((v): v is string => Boolean(v)),
    trailerUrl: raw.trailer?.url ?? "",
    broadcast: raw.broadcast?.string ?? "",
  };
}

async function fetchJsonWithRetry<T>(
  url: string,
  signal?: AbortSignal
): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(url, { signal });
    if (res.status === 429 && attempt === 0) {
      await new Promise((r) => setTimeout(r, 900));
      continue;
    }
    if (!res.ok) throw new Error(`Jikan API error: ${res.status}`);
    return (await res.json()) as T;
  }
  throw new Error("Jikan API rate limited");
}

function dedupeByMalId(list: AnimeItem[]): AnimeItem[] {
  const seen = new Set<number>();
  return list.filter((item) => {
    if (seen.has(item.malId)) return false;
    seen.add(item.malId);
    return true;
  });
}

export async function fetchSeasonNow(signal?: AbortSignal): Promise<AnimeItem[]> {
  const key = "season-now";
  const cached = listCache.get(key);
  if (cached) return cached;

  const json = await fetchJsonWithRetry<{ data?: RawJikanAnime[] }>(
    `${JIKAN_BASE}/seasons/now?sfw=true&limit=24`,
    signal
  );
  const items = dedupeByMalId((json.data ?? []).map(normalizeAnime));
  listCache.set(key, items);
  items.forEach((a) => detailCache.set(a.malId, a));
  return items;
}

export async function fetchScheduleByDay(
  day: ScheduleDay,
  signal?: AbortSignal
): Promise<AnimeItem[]> {
  const key = `schedule-${day}`;
  const cached = listCache.get(key);
  if (cached) return cached;

  const json = await fetchJsonWithRetry<{ data?: RawJikanAnime[] }>(
    `${JIKAN_BASE}/schedules?filter=${day}&sfw=true&limit=24`,
    signal
  );
  const items = dedupeByMalId((json.data ?? []).map(normalizeAnime));
  listCache.set(key, items);
  items.forEach((a) => detailCache.set(a.malId, a));
  return items;
}

export async function searchAnime(
  query: string,
  signal?: AbortSignal
): Promise<AnimeItem[]> {
  const clean = query.trim();
  if (!clean) return fetchSeasonNow(signal);

  const key = `search-${clean.toLowerCase()}`;
  const cached = listCache.get(key);
  if (cached) return cached;

  const json = await fetchJsonWithRetry<{ data?: RawJikanAnime[] }>(
    `${JIKAN_BASE}/anime?q=${encodeURIComponent(clean)}&sfw=true&limit=24&order_by=members&sort=desc`,
    signal
  );
  const items = dedupeByMalId((json.data ?? []).map(normalizeAnime));
  listCache.set(key, items);
  items.forEach((a) => detailCache.set(a.malId, a));
  return items;
}

export async function fetchAnimeById(
  malId: number,
  signal?: AbortSignal
): Promise<AnimeItem> {
  const cached = detailCache.get(malId);
  if (cached) return cached;

  const json = await fetchJsonWithRetry<{ data: RawJikanAnime }>(
    `${JIKAN_BASE}/anime/${malId}`,
    signal
  );
  const item = normalizeAnime(json.data);
  detailCache.set(malId, item);
  return item;
}

export function getTodayScheduleDay(): ScheduleDay {
  const days: ScheduleDay[] = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ];
  return days[new Date().getDay()] ?? "monday";
}
