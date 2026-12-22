const CACHE_KEY = "anishelf_tr_id_v1";
const mem = new Map<string, string>();
let loaded = false;

function loadCache() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    Object.entries(parsed).forEach(([k, v]) => mem.set(k, v));
  } catch {
    // ignore
  }
}

export async function translateSynopsisToId(
  text: string,
  signal?: AbortSignal
): Promise<string> {
  const clean = text.trim();
  if (!clean) return "";
  loadCache();
  const hit = mem.get(clean);
  if (hit) return hit;

  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=id&dt=t&q=${encodeURIComponent(
        clean
      )}`,
      { signal }
    );
    if (!res.ok) return clean;
    const data = (await res.json()) as unknown[];
    const segments = Array.isArray(data[0]) ? data[0] : [];
    const tr = segments
      .map((s) => (Array.isArray(s) && typeof s[0] === "string" ? s[0] : ""))
      .join("")
      .trim();
    if (!tr) return clean;
    mem.set(clean, tr);
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify(Object.fromEntries(Array.from(mem.entries()).slice(-150)))
      );
    } catch {
      // ignore
    }
    return tr;
  } catch {
    return clean;
  }
}
