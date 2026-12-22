import { useCallback, useEffect, useState } from "react";
import { Minus, Plus, Search } from "lucide-react";
import {
  fetchAnimeById,
  fetchScheduleByDay,
  fetchSeasonNow,
  getTodayScheduleDay,
  searchAnime,
  type AnimeItem,
  type ScheduleDay,
} from "./lib/jikanApi";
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
const SHELF_KEY = "anishelf_shelf";
const DAYS: ScheduleDay[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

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

  const [tab, setTab] = useState<"season" | "schedule" | "shelf">("season");
  const [day, setDay] = useState<ScheduleDay>(getTodayScheduleDay);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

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
    const t = setTimeout(() => setDebouncedQuery(searchInput.trim()), 420);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (tab === "shelf") return;
    const controller = new AbortController();
    setLoading(true);
    setError("");

    const promise = debouncedQuery
      ? searchAnime(debouncedQuery, controller.signal)
      : tab === "schedule"
        ? fetchScheduleByDay(day, controller.signal)
        : fetchSeasonNow(controller.signal);

    promise
      .then((res) => setItems(res))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError("fetch_error");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [tab, day, debouncedQuery, tick]);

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
        const existing = prev[anime.malId];
        const watchedEpisodes =
          status === "completed" && anime.episodes
            ? anime.episodes
            : existing?.watchedEpisodes ?? 0;
        return {
          ...prev,
          [anime.malId]: {
            malId: anime.malId,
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

  const handleStepEpisode = useCallback((malId: number, delta: number) => {
    setShelf((prev) => {
      const target = prev[malId];
      if (!target) return prev;
      return { ...prev, [malId]: incrementEpisode(target, delta) };
    });
  }, []);

  const handleRemoveFromShelf = useCallback((malId: number) => {
    setShelf((prev) => {
      const next = { ...prev };
      delete next[malId];
      return next;
    });
  }, []);

  const shelfList = Object.values(shelf).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
  const shelfStats = summarizeShelf(shelf);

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
            tracked={detail ? shelf[detail.malId] : undefined}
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex rounded-xl bg-[#F5F5F7] p-1 self-start">
                {(
                  [
                    { id: "season", label: copy.tabSeason },
                    { id: "schedule", label: copy.tabSchedule },
                    {
                      id: "shelf",
                      label: `${copy.tabShelf} (${shelfList.length})`,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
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

            {/* Day selector for Schedule tab */}
            {tab === "schedule" && !debouncedQuery && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDay(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                      day === d
                        ? "bg-[#141416] text-white"
                        : "bg-[#F5F5F7] text-[#686870] hover:text-[#141416]"
                    }`}
                  >
                    {copy.days[d]}
                  </button>
                ))}
              </div>
            )}

            {/* Shelf Tab */}
            {tab === "shelf" ? (
              shelfList.length === 0 ? (
                <div className="rounded-2xl border border-[#ECECEF] p-14 text-center">
                  <p className="text-sm text-[#686870]">{copy.emptyShelf}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-xs text-[#686870] tabular-nums">
                    {shelfStats.watching} {copy.statusWatching.toLowerCase()} /{" "}
                    {shelfStats.completed} {copy.statusCompleted.toLowerCase()}{" "}
                    / {shelfStats.totalEpisodes} {copy.episodes.toLowerCase()}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {shelfList.map((entry) => (
                      <div
                        key={entry.malId}
                        className="flex items-center gap-3.5 p-3 rounded-2xl border border-[#ECECEF] bg-white"
                      >
                        <button
                          type="button"
                          onClick={() => pushSelection(entry.malId)}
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
                            onClick={() => pushSelection(entry.malId)}
                            className="text-sm font-bold text-[#141416] hover:text-[#1D4ED8] truncate block w-full text-left cursor-pointer"
                          >
                            {entry.title}
                          </button>
                          <div className="mt-2 flex items-center gap-2">
                            <div className="inline-flex items-center rounded-lg border border-[#E4E4E8] overflow-hidden">
                              <button
                                type="button"
                                onClick={() => handleStepEpisode(entry.malId, -1)}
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
                                onClick={() => handleStepEpisode(entry.malId, 1)}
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
                </div>
              )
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
                    key={anime.malId}
                    anime={anime}
                    tracked={shelf[anime.malId]}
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
