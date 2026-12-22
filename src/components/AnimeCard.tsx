import { memo } from "react";
import { Clock, Star } from "lucide-react";
import { formatCountdown, type AnimeItem } from "../lib/anilistApi";
import type { Locale } from "../lib/i18n";
import type { TrackedAnime } from "../lib/tracker";

interface AnimeCardProps {
  anime: AnimeItem;
  tracked?: TrackedAnime;
  locale: Locale;
  onSelect: (id: number) => void;
}

export const AnimeCard = memo(function AnimeCard({
  anime,
  tracked,
  locale,
  onSelect,
}: AnimeCardProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(anime.id)}
      className="anime-card group text-left flex flex-col cursor-pointer focus:outline-none"
    >
      <div className="relative aspect-[3/4] w-full rounded-2xl overflow-hidden bg-[#F5F5F7] border border-[#ECECEF] group-hover:border-[#141416] transition-colors">
        {anime.image && (
          <img
            src={anime.image}
            alt={anime.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        )}

        {anime.score !== null && (
          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-white/95 text-[11px] font-bold text-[#141416] inline-flex items-center gap-1 shadow-2xs tabular-nums">
            <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
            {anime.score.toFixed(1)}
          </span>
        )}

        {anime.nextAiring && (
          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-[#141416]/90 text-white text-[10px] font-semibold inline-flex items-center gap-1 tabular-nums">
            <Clock className="w-2.5 h-2.5" />
            Ep {anime.nextAiring.episode} ·{" "}
            {formatCountdown(anime.nextAiring.timeUntilAiring, locale)}
          </span>
        )}

        {tracked && (
          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-[#1D4ED8] text-white text-[10px] font-semibold tabular-nums shadow-2xs">
            {tracked.watchedEpisodes}
            {tracked.totalEpisodes ? `/${tracked.totalEpisodes}` : " ep"}
          </span>
        )}
      </div>

      <h3 className="mt-2.5 text-sm font-semibold text-[#141416] leading-snug line-clamp-2 group-hover:text-[#1D4ED8] transition-colors">
        {anime.title}
      </h3>
      <p className="mt-0.5 text-xs text-[#8E8E95] truncate">
        {[anime.format, anime.episodes ? `${anime.episodes} ep` : ""]
          .filter(Boolean)
          .join(" / ")}
      </p>
    </button>
  );
});
