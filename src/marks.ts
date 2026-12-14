// The player's own marks: a name and a note at a spot, kept in this browser's localStorage. They move
// between devices as text (copy on one, paste on the other), since there is no server. Anything read
// back, from storage or a paste, is checked and trimmed: it may be old, edited or not ours at all.

export type Mark = { id: string; x: number; y: number; title: string; note: string; ts: number };

const KEY = "marks";
export const LIMITS = { title: 80, note: 1000, marks: 500, paste: 200_000 };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/** The valid marks in a parsed value, the rest dropped. Positions must be on the map's 0..1024 square. */
export function parseMarks(value: unknown): Mark[] {
  if (!Array.isArray(value)) return [];
  const out: Mark[] = [];
  const seen = new Set<string>();
  for (const v of value as unknown[]) {
    if (!v || typeof v !== "object") continue;
    const o = v as Record<string, unknown>;
    const x = num(o.x),
      y = num(o.y);
    const id = str(o.id, 40);
    const title = str(o.title, LIMITS.title);
    if (x === undefined || y === undefined || x < 0 || x > 1024 || y < 0 || y > 1024) continue;
    if (!/^mark-[\w-]+$/.test(id) || seen.has(id) || !title) continue;
    seen.add(id);
    out.push({ id, x, y, title, note: str(o.note, LIMITS.note), ts: num(o.ts) ?? 0 });
    if (out.length >= LIMITS.marks) break;
  }
  return out;
}

export function loadMarks(): Mark[] {
  try {
    return parseMarks(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    return [];
  }
}

export function saveMarks(marks: Mark[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(marks));
  } catch {
    /* private mode or full: they last until the page closes */
  }
}

export const newMarkId = () => `mark-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Keeps a spot on the map's square, so a mark made at the edge of the view still loads next time. */
export const clampToMap = (v: number) => Math.min(1024, Math.max(0, v));

export type ImportResult = { marks: Mark[]; added: number; updated: number; skipped: number };

/**
 * Marks pasted from another device, merged into these. Of two copies of one mark (same id) the
 * newer edit wins. skipped counts what was pasted but not taken: invalid entries, older copies,
 * and new marks past the limit.
 */
export function importMarks(mine: Mark[], text: string): ImportResult | undefined {
  if (text.length > LIMITS.paste) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return undefined;
  }
  const incoming = parseMarks(parsed);
  if (!incoming.length) return undefined;
  const pasted = Array.isArray(parsed) ? parsed.length : incoming.length;
  const byId = new Map(mine.map((m) => [m.id, m]));
  let added = 0,
    updated = 0;
  for (const m of incoming) {
    const here = byId.get(m.id);
    if (here) {
      if (m.ts > here.ts) {
        byId.set(m.id, m);
        updated++;
      }
    } else if (byId.size < LIMITS.marks) {
      byId.set(m.id, m);
      added++;
    }
  }
  return { marks: [...byId.values()], added, updated, skipped: pasted - added - updated };
}

export const exportMarks = (marks: Mark[]) => JSON.stringify(marks);
