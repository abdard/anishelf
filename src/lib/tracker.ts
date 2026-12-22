export type AnimeWatchStatus = "watching" | "completed" | "plan";

export interface TrackedAnime {
  malId: number;
  title: string;
  image: string;
  totalEpisodes: number | null;
  watchedEpisodes: number;
  status: AnimeWatchStatus;
  updatedAt: string;
}

export type ShelfMap = Record<number, TrackedAnime>;

export function incrementEpisode(
  entry: TrackedAnime,
  delta: number
): TrackedAnime {
  const max = entry.totalEpisodes ?? 9999;
  const nextEp = Math.max(0, Math.min(max, entry.watchedEpisodes + delta));
  const nextStatus: AnimeWatchStatus =
    entry.totalEpisodes && nextEp >= entry.totalEpisodes
      ? "completed"
      : nextEp > 0
        ? "watching"
        : entry.status;

  return {
    ...entry,
    watchedEpisodes: nextEp,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  };
}

export function summarizeShelf(shelf: ShelfMap): {
  watching: number;
  completed: number;
  plan: number;
  totalEpisodes: number;
} {
  let watching = 0;
  let completed = 0;
  let plan = 0;
  let totalEpisodes = 0;

  for (const item of Object.values(shelf)) {
    if (item.status === "watching") watching += 1;
    else if (item.status === "completed") completed += 1;
    else plan += 1;
    totalEpisodes += item.watchedEpisodes;
  }

  return { watching, completed, plan, totalEpisodes };
}
