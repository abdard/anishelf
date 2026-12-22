import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Minus, Plus, RotateCcw, Search, Upload } from "lucide-react";
import {
  ANIME_FORMATS,
  ANIME_GENRES,
  fetchAnimeById,
  fetchAnimeCatalog,
  type AnimeItem,
} from "./lib/anilistApi";
import { ANI_COPY, type Locale } from "./lib/i18n";
import {
  incrementEpisode,
  summarizeShelf,
  type AnimeWatchStatus,
  type ShelfMap,
} from "./lib/tracker";
import { AnimeCard } from "./components/AnimeCard";
import { AnimeDetail } from "./components/AnimeDetail";

const LOCALE_KEY = "anishelf_locale";
const SHELF_KEY = "anishelf_shelf_v2";

function readIdFromUrl(): number | null {
  try {
    const raw = new URLSearchParams(window.location.search).get("id");
    const n = raw ? Number(raw) : NaN;
    return Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      return localStorage.getItem(LOCALE_KEY) === "en" ? "en" : "id";
    } catch {
      return "id";
    }
  });
  const copy = ANI_COPY[locale];

  const [tab, setTab] = useState<"season" | "trending" | "airing" | "shelf">(
    "season"
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [format, setFormat] = useState("");
  const [sort, setSort] = useState<
    "POPULARITY_DESC" | "SCORE_DESC" | "TRENDING_DESC"
  >("POPULARITY_DESC");
  const [shelfStatus, setShelfStatus] = useState<AnimeWatchStatus | "all">(
    "all"
  );
  const [importNotice, setImportNotice] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<AnimeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  const [selectedId, setSelectedId] = useState<number | null>(readIdFromUrl);
  const [detail, setDetail] = useState<AnimeItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [detailTick, setDetailTick] = useState(0);

  const [shelf, setShelf] = useState<ShelfMap>(() => {
    try {
      const raw = localStorage.getItem(SHELF_KEY);
      return raw ? (JSON.parse(raw) as ShelfMap) : {};
    } catch {
      return {};
    }
  });

  const pushSelection = useCallback((id: number | null) => {
    setSelectedId(id);
    const url = new URL(window.location.href);
    if (id === null) url.searchParams.delete("id");
    else url.searchParams.set("id", String(id));
    window.history.pushState({ id }, "", url.toString());
  }, []);

  useEffect(() => {
    const onPop = () => setSelectedId(readIdFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LOCALE_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale]);

  useEffect(() => {
    try {
      localStorage.setItem(SHELF_KEY, JSON.stringify(shelf));
    } catch {
      // ignore
    }
  }, [shelf]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchInput.trim()), 340);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (tab === "shelf") return;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetchAnimeCatalog(
      {
        mode: tab,
        search: debouncedQuery,
        genre,
        format,
        sort: tab === "trending" ? "TRENDING_DESC" : sort,
      },
      controller.signal
    )
      .then((res) => setItems(res))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("fetch_error");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [tab, debouncedQuery, genre, format, sort, tick]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    const controller = new AbortController();
    setDetailLoading(true);
    setDetailError("");

    fetchAnimeById(selectedId, controller.signal)
      .then((res) => setDetail(res))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setDetailError("detail_error");
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });

    return () => controller.abort();
  }, [selectedId, detailTick]);

  const handleSaveToShelf = useCallback(
    (anime: AnimeItem, status: AnimeWatchStatus) => {
      setShelf((prev) => {
        const existing = prev[anime.id];
        const watchedEpisodes =
          status === "completed" && anime.episodes
            ? anime.episodes
            : existing?.watchedEpisodes ?? 0;
        return {
          ...prev,
          [anime.id]: {
            id: anime.id,
            title: anime.title,
            image: anime.image,
            totalEpisodes: anime.episodes,
            watchedEpisodes,
            status,
            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    []
  );

  const handleStepEpisode = useCallback((id: number, delta: number) => {
    setShelf((prev) => {
      const target = prev[id];
      if (!target) return prev;
      return { ...prev, [id]: incrementEpisode(target, delta) };
    });
  }, []);

  const handleRemoveFromShelf = useCallback((id: number) => {
    setShelf((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(shelf, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "anishelf-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ShelfMap;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          setShelf(parsed);
          setImportNotice(copy.importSuccess);
          setTimeout(() => setImportNotice(""), 2400);
        }
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  const allShelf = Object.values(shelf).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
  const filteredShelf =
    shelfStatus === "all"
      ? allShelf
      : allShelf.filter((item) => item.status === shelfStatus);
  const shelfStats = summarizeShelf(shelf);
  const hasFilter = Boolean(searchInput.trim() || genre || format);

  return (
    <div className="min-h-screen bg-white text-[#141416] pb-16">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#ECECEF]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => pushSelection(null)}
            className="text-lg font-bold tracking-tight text-[#141416] cursor-pointer"
          >
            AniShelf
          </button>

          <div
            role="group"
            aria-label="Language"
            className="inline-flex rounded-lg bg-[#F5F5F7] p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => setLocale("id")}
              className={`px-2 py-1 rounded-md cursor-pointer ${
                locale === "id"
                  ? "bg-white text-[#141416] shadow-2xs"
                  : "text-[#8E8E95]"
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`px-2 py-1 rounded-md cursor-pointer ${
                locale === "en"
                  ? "bg-white text-[#141416] shadow-2xs"
                  : "text-[#8E8E95]"
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-7">
        {selectedId !== null ? (
          <AnimeDetail
            anime={detail}
            loading={detailLoading}
            error={detailError}
            tracked={detail ? shelf[detail.id] : undefined}
            locale={locale}
            copy={copy}
            onBack={() => pushSelection(null)}
            onRetry={() => setDetailTick((t) => t + 1)}
            onSaveToShelf={handleSaveToShelf}
            onStepEpisode={handleStepEpisode}
            onRemoveFromShelf={handleRemoveFromShelf}
          />
        ) : (
          <section className="space-y-6">
            {/* Navigation Tabs + Search */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-[#F5F5F7] p-1 self-start overflow-x-auto max-w-full">
                  {(
                    [
                      { id: "season", label: copy.tabSeason },
                      { id: "trending", label: copy.tabTrending },
                      { id: "airing", label: copy.tabAiring },
                      {
                        id: "shelf",
                        label: `${copy.tabShelf} (${allShelf.length})`,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                        tab === item.id
                          ? "bg-white text-[#141416] shadow-2xs"
                          : "text-[#686870] hover:text-[#141416]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {tab !== "shelf" && (
                  <div className="relative flex-1 sm:max-w-xs">
                    <Search className="w-4 h-4 text-[#8E8E95] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder={copy.searchPlaceholder}
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-[#F5F5F7] text-[#141416] placeholder:text-[#8E8E95] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                  </div>
                )}
              </div>

              {/* Filters for Browse Tabs */}
              {tab !== "shelf" && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={copy.allGenres}
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#F5F5F7] text-xs font-medium text-[#141416] cursor-pointer"
                  >
                    <option value="">{copy.allGenres}</option>
                    {ANIME_GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={copy.allFormats}
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-[#F5F5F7] text-xs font-medium text-[#141416] cursor-pointer"
                  >
                    <option value="">{copy.allFormats}</option>
                    {ANIME_FORMATS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>

                  {tab !== "trending" && (
                    <select
                      aria-label="Sort"
                      value={sort}
                      onChange={(e) =>
                        setSort(
                          e.target.value as
                            | "POPULARITY_DESC"
                            | "SCORE_DESC"
                            | "TRENDING_DESC"
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#F5F5F7] text-xs font-medium text-[#141416] cursor-pointer"
                    >
                      <option value="POPULARITY_DESC">{copy.sortPopular}</option>
                      <option value="SCORE_DESC">{copy.sortScore}</option>
                      <option value="TRENDING_DESC">{copy.sortTrending}</option>
                    </select>
                  )}

                  {hasFilter && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchInput("");
                        setDebouncedQuery("");
                        setGenre("");
                        setFormat("");
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#686870] hover:text-[#141416] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{copy.reset}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Shelf Tab */}
            {tab === "shelf" ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "all", label: copy.allShelfStatuses },
                        { id: "watching", label: copy.statusWatching },
                        { id: "completed", label: copy.statusCompleted },
                        { id: "plan", label: copy.statusPlan },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setShelfStatus(st.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          shelfStatus === st.id
                            ? "bg-[#141416] text-white"
                            : "bg-[#F5F5F7] text-[#686870] hover:text-[#141416]"
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="px-3 py-1.5 rounded-lg border border-[#E4E4E8] text-xs font-medium text-[#141416] hover:bg-[#F5F5F7] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{copy.exportJson}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg border border-[#E4E4E8] text-xs font-medium text-[#141416] hover:bg-[#F5F5F7] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{copy.importJson}</span>
                    </button>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </div>
                </div>

                {importNotice && (
                  <p className="text-xs font-medium text-emerald-700">
                    {importNotice}
                  </p>
                )}

                {filteredShelf.length === 0 ? (
                  <div className="rounded-2xl border border-[#ECECEF] p-14 text-center">
                    <p className="text-sm text-[#686870]">{copy.emptyShelf}</p>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-[#686870] tabular-nums">
                      {shelfStats.watching} {copy.statusWatching.toLowerCase()}{" "}
                      / {shelfStats.completed}{" "}
                      {copy.statusCompleted.toLowerCase()} /{" "}
                      {shelfStats.totalEpisodes} {copy.episodes.toLowerCase()}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {filteredShelf.map((entry) => (
                        <div
                          key={entry.id}
                          className="flex items-center gap-3.5 p-3 rounded-2xl border border-[#ECECEF] bg-white"
                        >
                          <button
                            type="button"
                            onClick={() => pushSelection(entry.id)}
                            className="w-14 aspect-[3/4] rounded-xl overflow-hidden bg-[#F5F5F7] shrink-0 cursor-pointer"
                          >
                            {entry.image && (
                              <img
                                src={entry.image}
                                alt={entry.title}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => pushSelection(entry.id)}
                              className="text-sm font-bold text-[#141416] hover:text-[#1D4ED8] truncate block w-full text-left cursor-pointer"
                            >
                              {entry.title}
                            </button>
                            <div className="mt-2 flex items-center gap-2">
                              <div className="inline-flex items-center rounded-lg border border-[#E4E4E8] overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => handleStepEpisode(entry.id, -1)}
                                  disabled={entry.watchedEpisodes <= 0}
                                  className="w-7 h-7 flex items-center justify-center text-[#52525B] hover:bg-[#F5F5F7] disabled:opacity-35 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-2.5 text-xs font-bold tabular-nums">
                                  {entry.watchedEpisodes}/
                                  {entry.totalEpisodes ?? "?"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleStepEpisode(entry.id, 1)}
                                  disabled={
                                    entry.totalEpisodes !== null &&
                                    entry.watchedEpisodes >= entry.totalEpisodes
                                  }
                                  className="w-7 h-7 flex items-center justify-center text-[#52525B] hover:bg-[#F5F5F7] disabled:opacity-35 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-[#ECECEF] p-12 text-center">
                <p className="text-sm text-[#141416]">{copy.errorFetch}</p>
                <button
                  type="button"
                  onClick={() => setTick((t) => t + 1)}
                  className="mt-4 px-4 py-2 rounded-xl bg-[#141416] text-white text-xs font-semibold cursor-pointer"
                >
                  {copy.retry}
                </button>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {Array.from({ length: 15 }).map((_, i) => (
                  <div key={i} className="animate-pulse space-y-2">
                    <div className="aspect-[3/4] rounded-2xl bg-[#F5F5F7]" />
                    <div className="h-3.5 w-4/5 bg-[#EBEBEF] rounded" />
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-2xl border border-[#ECECEF] p-14 text-center">
                <p className="text-sm text-[#686870]">{copy.emptyResult}</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {items.map((anime) => (
                  <AnimeCard
                    key={anime.id}
                    anime={anime}
                    tracked={shelf[anime.id]}
                    locale={locale}
                    onSelect={(id) => {
                      pushSelection(id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
