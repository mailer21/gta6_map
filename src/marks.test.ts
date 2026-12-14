import { describe, expect, it } from "vitest";
import { clampToMap, exportMarks, importMarks, LIMITS, parseMarks, type Mark } from "./marks";

const mark = (id: string, extra: Partial<Mark> = {}): Mark => ({
  id,
  x: 500,
  y: 400,
  title: "Car wash",
  note: "",
  ts: 1,
  ...extra,
});

describe("parseMarks", () => {
  it("keeps valid marks and drops the rest", () => {
    const input = [
      mark("mark-a"),
      mark("mark-a"), // duplicate id
      { ...mark("mark-b"), x: 2000 }, // off the map
      { ...mark("mark-c"), title: "  " }, // no name
      { ...mark("bad id") },
      "nope",
      null,
      { ...mark("mark-d"), x: "500" },
    ];
    expect(parseMarks(input).map((m) => m.id)).toEqual(["mark-a"]);
    expect(parseMarks({ not: "a list" })).toEqual([]);
  });

  it("trims and cuts long text, keeping markup as plain text", () => {
    const [m] = parseMarks([mark("mark-a", { title: ` <b>${"x".repeat(200)}`, note: "<img src=x>" })]);
    expect(m.title).toHaveLength(LIMITS.title);
    expect(m.title.startsWith("<b>")).toBe(true);
    expect(m.note).toBe("<img src=x>");
  });
});

describe("importMarks", () => {
  it("adds new marks, takes newer copies and keeps newer local edits", () => {
    const mine = [mark("mark-a", { ts: 5 }), mark("mark-b", { ts: 5, title: "Edited here" })];
    const pasted = exportMarks([
      mark("mark-a", { ts: 9, title: "Renamed there" }),
      mark("mark-b", { ts: 1, title: "Old copy" }),
      mark("mark-c"),
    ]);
    const r = importMarks(mine, pasted)!;
    expect([r.added, r.updated, r.skipped]).toEqual([1, 1, 1]);
    expect(r.marks.map((m) => `${m.id}:${m.title}`)).toEqual([
      "mark-a:Renamed there",
      "mark-b:Edited here",
      "mark-c:Car wash",
    ]);
  });

  it("counts invalid entries and marks past the limit as skipped, not added", () => {
    const full = Array.from({ length: LIMITS.marks - 1 }, (_, i) => mark(`mark-${i}`));
    const r = importMarks(full, exportMarks([mark("mark-new1"), mark("mark-new2")]).replace("]", ',{"id":"bad"}]'))!;
    expect([r.added, r.updated, r.skipped]).toEqual([1, 0, 2]);
    expect(r.marks).toHaveLength(LIMITS.marks);
  });

  it("rejects text that isn't a list of marks, and oversized pastes", () => {
    expect(importMarks([], "hello")).toBeUndefined();
    expect(importMarks([], "[]")).toBeUndefined();
    expect(importMarks([], "x".repeat(LIMITS.paste + 1))).toBeUndefined();
  });
});

describe("clampToMap", () => {
  it("keeps a spot made past the edge of the tiles on the map, so it loads again", () => {
    expect([clampToMap(-12), clampToMap(500), clampToMap(1100)]).toEqual([0, 500, 1024]);
    expect(parseMarks([mark("mark-edge", { x: clampToMap(-12) })])).toHaveLength(1);
  });
});
