import { describe, expect, it } from "vitest";
import { formatCountdown } from "./anilistApi";
import { ANI_COPY } from "./i18n";
import { incrementEpisode, summarizeShelf } from "./tracker";

describe("AniShelf countdown & episode tracker", () => {
  it("formats next-airing countdown cleanly in ID and EN", () => {
    expect(formatCountdown(90000, "id")).toBe("1h 1j lagi");
    expect(formatCountdown(90000, "en")).toBe("in 1d 1h");
    expect(formatCountdown(3900, "id")).toBe("1j 5m lagi");
    expect(formatCountdown(0, "id")).toBe("Tayang sekarang");
  });

  it("increments episodes and auto-marks completed at final episode", () => {
    const base = {
      id: 1,
      title: "Frieren",
      image: "",
      totalEpisodes: 28,
      watchedEpisodes: 27,
      status: "watching" as const,
      updatedAt: "",
    };
    const next = incrementEpisode(base, 1);
    expect(next.watchedEpisodes).toBe(28);
    expect(next.status).toBe("completed");
  });

  it("summarizes shelf counts cleanly", () => {
    const stats = summarizeShelf({
      1: {
        id: 1,
        title: "A",
        image: "",
        totalEpisodes: 12,
        watchedEpisodes: 12,
        status: "completed",
        updatedAt: "",
      },
      2: {
        id: 2,
        title: "B",
        image: "",
        totalEpisodes: 24,
        watchedEpisodes: 5,
        status: "watching",
        updatedAt: "",
      },
    });
    expect(stats).toEqual({
      watching: 1,
      completed: 1,
      plan: 0,
      totalEpisodes: 17,
    });
  });

  it("keeps ID and EN copy keys in sync", () => {
    expect(Object.keys(ANI_COPY.id).sort()).toEqual(
      Object.keys(ANI_COPY.en).sort()
    );
  });
});
