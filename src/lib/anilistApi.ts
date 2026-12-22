const ANILIST_ENDPOINT = "https://graphql.anilist.co";

export interface StreamingLink {
  site: string;
  url: string;
}

export interface NextAiringInfo {
  episode: number;
  timeUntilAiring: number; // seconds
  airingAt: number; // unix timestamp seconds
}

export interface AnimeItem {
  id: number;
  title: string;
  titleNative: string;
  image: string;
  score: number | null; // 0..100 normalized to 0..10
  episodes: number | null;
  status: string;
  format: string;
  season: string;
  year: number | null;
  synopsis: string;
  studios: string[];
  genres: string[];
  trailerUrl: string;
  nextAiring: NextAiringInfo | null;
  streamingLinks: StreamingLink[];
}

export const ANIME_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Mystery",
  "Romance",
  "Sci-Fi",
  "Slice of Life",
  "Sports",
  "Supernatural",
  "Thriller",
] as const;

export const ANIME_FORMATS = ["TV", "MOVIE", "OVA", "ONA"] as const;

interface RawAniListMedia {
  id: number;
  title?: {
    romaji?: string | null;
    english?: string | null;
    native?: string | null;
  };
  coverImage?: { extraLarge?: string | null; large?: string | null };
  averageScore?: number | null;
  episodes?: number | null;
  status?: string | null;
  format?: string | null;
  season?: string | null;
  seasonYear?: number | null;
  description?: string | null;
  genres?: string[];
  studios?: { nodes?: Array<{ name?: string }> };
  trailer?: { id?: string | null; site?: string | null } | null;
  nextAiringEpisode?: {
    episode?: number;
    timeUntilAiring?: number;
    airingAt?: number;
  } | null;
  externalLinks?: Array<{
    site?: string;
    url?: string;
    type?: string;
  }>;
}

const MEDIA_FIELDS = `
  id
  title { romaji english native }
  coverImage { extraLarge large }
  averageScore
  episodes
  status
  format
  season
  seasonYear
  description(asHtml: false)
  genres
  studios(isMain: true) { nodes { name } }
  trailer { id site }
  nextAiringEpisode { episode timeUntilAiring airingAt }
  externalLinks { site url type }
`;

const listCache = new Map<string, AnimeItem[]>();
const detailCache = new Map<number, AnimeItem>();

function stripHtmlTags(input: string): string {
  return input
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeMedia(raw: RawAniListMedia): AnimeItem {
  const trailerUrl =
    raw.trailer?.site === "youtube" && raw.trailer.id
      ? `https://www.youtube.com/watch?v=${raw.trailer.id}`
      : "";

  const streamingLinks: StreamingLink[] = (raw.externalLinks ?? [])
    .filter(
      (l): l is { site: string; url: string; type: string } =>
        l.type === "STREAMING" && Boolean(l.site) && Boolean(l.url)
    )
    .slice(0, 5)
    .map((l) => ({ site: l.site, url: l.url }));

  const nextAiring =
    raw.nextAiringEpisode?.episode &&
    typeof raw.nextAiringEpisode.timeUntilAiring === "number"
      ? {
          episode: raw.nextAiringEpisode.episode,
          timeUntilAiring: raw.nextAiringEpisode.timeUntilAiring,
          airingAt: raw.nextAiringEpisode.airingAt ?? 0,
        }
      : null;

  return {
    id: raw.id,
    title: raw.title?.english || raw.title?.romaji || "Untitled",
    titleNative: raw.title?.native || "",
    image: raw.coverImage?.extraLarge || raw.coverImage?.large || "",
    score:
      typeof raw.averageScore === "number"
        ? Math.round((raw.averageScore / 10) * 10) / 10
        : null,
    episodes: typeof raw.episodes === "number" ? raw.episodes : null,
    status: raw.status ?? "",
    format: raw.format ?? "TV",
    season: raw.season ?? "",
    year: typeof raw.seasonYear === "number" ? raw.seasonYear : null,
    synopsis: stripHtmlTags(raw.description ?? ""),
    studios: (raw.studios?.nodes ?? [])
      .map((s) => s.name)
      .filter((v): v is string => Boolean(v)),
    genres: raw.genres ?? [],
    trailerUrl,
    nextAiring,
    streamingLinks,
  };
}

async function queryAniList<T>(
  query: string,
  variables: Record<string, unknown>,
  signal?: AbortSignal
): Promise<T> {
  const res = await fetch(ANILIST_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query, variables }),
    signal,
  });

  if (!res.ok) throw new Error(`AniList API error: ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
  if (!json.data) {
    throw new Error(json.errors?.[0]?.message ?? "AniList empty response");
  }
  return json.data;
}

export interface BrowseParams {
  mode: "season" | "trending" | "airing";
  search?: string;
  genre?: string;
  format?: string;
  sort?: "POPULARITY_DESC" | "SCORE_DESC" | "TRENDING_DESC";
}

export async function fetchAnimeCatalog(
  params: BrowseParams,
  signal?: AbortSignal
): Promise<AnimeItem[]> {
  const key = JSON.stringify(params);
  const cached = listCache.get(key);
  if (cached) return cached;

  const sort =
    params.sort ??
    (params.mode === "trending" ? "TRENDING_DESC" : "POPULARITY_DESC");

  const status =
    params.search?.trim()
      ? undefined
      : params.mode === "season" || params.mode === "airing"
        ? "RELEASING"
        : undefined;

  const query = `
    query ($search: String, $genre: String, $format: MediaFormat, $status: MediaStatus, $sort: [MediaSort]) {
      Page(page: 1, perPage: 24) {
        media(
          type: ANIME
          isAdult: false
          search: $search
          genre: $genre
          format: $format
          status: $status
          sort: $sort
        ) {
          ${MEDIA_FIELDS}
        }
      }
    }
  `;

  const data = await queryAniList<{ Page: { media: RawAniListMedia[] } }>(
    query,
    {
      search: params.search?.trim() || undefined,
      genre: params.genre || undefined,
      format: params.format || undefined,
      status,
      sort: [sort],
    },
    signal
  );

  let items = (data.Page.media ?? []).map(normalizeMedia);

  // For airing schedule mode, sort soonest-airing episode first
  if (params.mode === "airing" && !params.search?.trim()) {
    items = items
      .filter((a) => a.nextAiring !== null)
      .sort(
        (a, b) =>
          (a.nextAiring?.timeUntilAiring ?? Infinity) -
          (b.nextAiring?.timeUntilAiring ?? Infinity)
      );
  }

  listCache.set(key, items);
  items.forEach((a) => detailCache.set(a.id, a));
  return items;
}

export async function fetchAnimeById(
  id: number,
  signal?: AbortSignal
): Promise<AnimeItem> {
  const cached = detailCache.get(id);
  if (cached) return cached;

  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${MEDIA_FIELDS}
      }
    }
  `;

  const data = await queryAniList<{ Media: RawAniListMedia }>(
    query,
    { id },
    signal
  );

  const item = normalizeMedia(data.Media);
  detailCache.set(id, item);
  return item;
}

export function formatCountdown(
  seconds: number,
  locale: "id" | "en"
): string {
  if (seconds <= 0) return locale === "id" ? "Tayang sekarang" : "Airing now";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);

  if (locale === "id") {
    if (days > 0) return `${days}h ${hours}j lagi`;
    if (hours > 0) return `${hours}j ${mins}m lagi`;
    return `${Math.max(1, mins)}m lagi`;
  }
  if (days > 0) return `in ${days}d ${hours}h`;
  if (hours > 0) return `in ${hours}h ${mins}m`;
  return `in ${Math.max(1, mins)}m`;
}
