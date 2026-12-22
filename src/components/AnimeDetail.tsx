import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  ExternalLink,
  Link2,
  Loader2,
  Minus,
  Plus,
  Star,
  Tv,
} from "lucide-react";
import { formatCountdown, type AnimeItem } from "../lib/anilistApi";
import type { AniCopy, Locale } from "../lib/i18n";
import type { AnimeWatchStatus, TrackedAnime } from "../lib/tracker";
import { translateSynopsisToId } from "../lib/translate";

interface AnimeDetailProps {
  anime: AnimeItem | null;
  loading: boolean;
  error: string;
  tracked?: TrackedAnime;
  locale: Locale;
  copy: AniCopy;
  onBack: () => void;
  onRetry: () => void;
  onSaveToShelf: (anime: AnimeItem, status: AnimeWatchStatus) => void;
  onStepEpisode: (id: number, delta: number) => void;
  onRemoveFromShelf: (id: number) => void;
}

export function AnimeDetail({
  anime,
  loading,
  error,
  tracked,
  locale,
  copy,
  onBack,
  onRetry,
  onSaveToShelf,
  onStepEpisode,
  onRemoveFromShelf,
}: AnimeDetailProps) {
  const [copied, setCopied] = useState(false);
  const [idSynopsis, setIdSynopsis] = useState("");
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    if (!anime || locale !== "id" || !anime.synopsis) {
      setIdSynopsis("");
      setTranslating(false);
      return;
    }
    const controller = new AbortController();
    setTranslating(true);
    translateSynopsisToId(anime.synopsis, controller.signal)
      .then((tr) => {
        if (!controller.signal.aborted) setIdSynopsis(tr);
      })
      .finally(() => {
        if (!controller.signal.aborted) setTranslating(false);
      });
    return () => controller.abort();
  }, [anime, locale]);

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-5 h-5 animate-spin text-[#1D4ED8]" />
        <p className="text-sm text-[#686870]">{copy.loading}</p>
      </div>
    );
  }

  if (error || !anime) {
    return (
      <div className="py-20 text-center space-y-4">
        <p className="text-sm text-[#141416]">{copy.errorFetch}</p>
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl border border-[#E4E4E8] text-xs font-semibold cursor-pointer"
          >
            {copy.back}
          </button>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 rounded-xl bg-[#141416] text-white text-xs font-semibold cursor-pointer"
          >
            {copy.retry}
          </button>
        </div>
      </div>
    );
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  const displaySynopsis =
    locale === "id" && idSynopsis ? idSynopsis : anime.synopsis;

  return (
    <article className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#686870] hover:text-[#141416] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{copy.back}</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="px-3 py-1.5 rounded-xl border border-[#E4E4E8] bg-white text-xs font-semibold text-[#141416] hover:bg-[#F5F5F7] inline-flex items-center gap-1.5 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>{copy.copied}</span>
            </>
          ) : (
            <>
              <Link2 className="w-3.5 h-3.5" />
              <span>{copy.copyLink}</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-4 space-y-4">
          <div className="aspect-[3/4] rounded-2xl overflow-hidden bg-[#F5F5F7] border border-[#ECECEF]">
            {anime.image && (
              <img
                src={anime.image}
                alt={anime.title}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {anime.trailerUrl && (
            <a
              href={anime.trailerUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 rounded-xl border border-[#E4E4E8] text-xs font-semibold text-[#141416] hover:bg-[#F5F5F7] inline-flex items-center justify-center gap-1.5"
            >
              <span>{copy.watchTrailer}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}

          {anime.streamingLinks.length > 0 && (
            <div className="rounded-2xl border border-[#ECECEF] p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#141416]">
                <Tv className="w-4 h-4 text-[#1D4ED8]" />
                <span>{copy.watchOfficialTitle}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {anime.streamingLinks.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-[#F5F5F7] hover:bg-[#141416] hover:text-white text-xs font-medium text-[#141416] inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{link.site}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
              <p className="text-[11px] text-[#8E8E95]">
                {copy.creditLabel}: AniList
                {anime.studios[0] ? ` · ${anime.studios[0]}` : ""}
              </p>
            </div>
          )}
        </div>

        <div className="md:col-span-8 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#141416]">
              {anime.title}
            </h1>
            {anime.titleNative && (
              <p className="text-sm text-[#8E8E95] mt-1">{anime.titleNative}</p>
            )}
            <div className="flex flex-wrap gap-1.5 mt-3">
              {anime.genres.map((g) => (
                <span
                  key={g}
                  className="px-2.5 py-0.5 rounded-md bg-[#F5F5F7] text-xs font-medium text-[#52525B]"
                >
                  {g}
                </span>
              ))}
            </div>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-[#ECECEF] py-4 text-sm">
            <div>
              <dt className="text-xs text-[#8E8E95]">{copy.score}</dt>
              <dd className="font-bold text-[#141416] mt-0.5 inline-flex items-center gap-1 tabular-nums">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                {anime.score ? anime.score.toFixed(1) : "-"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#8E8E95]">{copy.episodes}</dt>
              <dd className="font-semibold text-[#141416] mt-0.5 tabular-nums">
                {anime.episodes ?? "?"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#8E8E95]">{copy.studio}</dt>
              <dd className="font-semibold text-[#141416] mt-0.5 truncate">
                {anime.studios[0] ?? "-"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#8E8E95]">{copy.formatLabel}</dt>
              <dd className="font-medium text-[#141416] mt-0.5">
                {anime.format}
                {anime.year ? ` (${anime.year})` : ""}
              </dd>
            </div>
          </dl>

          {anime.nextAiring && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 text-xs font-semibold text-blue-900 inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#1D4ED8]" />
              <span>
                {copy.nextEpisode}: Ep {anime.nextAiring.episode} ·{" "}
                {formatCountdown(anime.nextAiring.timeUntilAiring, locale)}
              </span>
            </div>
          )}

          {/* Tracker Box */}
          <div className="rounded-2xl border border-[#ECECEF] bg-[#FAFAFB] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "watching", label: copy.statusWatching },
                    { id: "completed", label: copy.statusCompleted },
                    { id: "plan", label: copy.statusPlan },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSaveToShelf(anime, st.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      tracked?.status === st.id
                        ? "bg-[#141416] text-white"
                        : "bg-white border border-[#E4E4E8] text-[#52525B] hover:text-[#141416]"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {tracked && (
                <button
                  type="button"
                  onClick={() => onRemoveFromShelf(anime.id)}
                  className="text-xs font-medium text-rose-600 hover:text-rose-800 cursor-pointer"
                >
                  {copy.removeFromShelf}
                </button>
              )}
            </div>

            {tracked ? (
              <div className="flex items-center gap-3 pt-2 border-t border-[#ECECEF]">
                <span className="text-xs text-[#686870]">{copy.episodes}:</span>
                <div className="inline-flex items-center rounded-xl border border-[#E4E4E8] bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onStepEpisode(anime.id, -1)}
                    disabled={tracked.watchedEpisodes <= 0}
                    className="w-8 h-8 flex items-center justify-center text-[#52525B] hover:bg-[#F5F5F7] disabled:opacity-35 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-xs font-bold tabular-nums">
                    {tracked.watchedEpisodes} / {tracked.totalEpisodes ?? "?"}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStepEpisode(anime.id, 1)}
                    disabled={
                      tracked.totalEpisodes !== null &&
                      tracked.watchedEpisodes >= tracked.totalEpisodes
                    }
                    className="w-8 h-8 flex items-center justify-center text-[#52525B] hover:bg-[#F5F5F7] disabled:opacity-35 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onSaveToShelf(anime, "watching")}
                className="px-4 py-2 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{copy.addToShelf}</span>
              </button>
            )}
          </div>

          {/* Synopsis */}
          {anime.synopsis && (
            <div className="max-w-[66ch] space-y-1.5">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold text-[#8E8E95]">
                  {copy.synopsis}
                </h2>
                {locale === "id" && translating && (
                  <span className="text-[11px] text-[#8E8E95]">
                    {copy.translating}
                  </span>
                )}
              </div>
              <p className="text-[15px] text-[#27272A] leading-[1.75] whitespace-pre-wrap">
                {displaySynopsis}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
