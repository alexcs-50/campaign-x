import { describe, it, expect } from "vitest";
import { optimize, defaults } from "../lib/optimizer";
import { demo, metric, validate, type Campaign } from "../lib/model";
import { rank } from "../lib/rank";
import { CsvReader, mapping, importCsv } from "../lib/csv";
import { binarySearch, Heap, Queue } from "../lib/structures";
import { trace, modes } from "../lib/traces";
const sample: Campaign[] = [
  { id: "A", spend: 10, conversions: 10, revenue: 50, budget: 10 },
  { id: "B", spend: 10, conversions: 8, revenue: 90, budget: 15 },
  { id: "C", spend: 10, conversions: 7, revenue: 25, budget: 20 },
];
const config = {
  ...defaults,
  active: false,
  budget: 25,
  max: 20,
  min: 10,
  unit: 5,
  algorithm: "Dynamic programming",
};
describe("reconstructed allocations", () => {
  for (const mode of ["Conversions", "Profit", "Revenue", "Target conversions"])
    it("matches exhaustive enumeration for " + mode, () => {
      for (const budget of [10, 15, 20, 25, 30, 35]) {
        const cfg = { ...config, budget, objective: mode, target: 12 };
        const possibilities = [];
        for (const a of [0, 10])
          for (const b of [0, 10, 15])
            for (const c of [0, 10, 15, 20]) {
              const spend = a + b + c;
              if (spend > budget) continue;
              const cv = a + 0.8 * b + 0.7 * c,
                rev = 5 * a + 9 * b + 2.5 * c;
              if (mode === "Target conversions" && cv < 12) continue;
              possibilities.push(
                mode === "Target conversions"
                  ? -spend
                  : mode === "Conversions"
                    ? cv
                    : mode === "Revenue"
                      ? rev
                      : rev - spend,
              );
            }
        if (!possibilities.length) {
          expect(() => optimize(sample, cfg)).toThrow();
          continue;
        }
        const r = optimize(sample, cfg);
        expect(mode === "Target conversions" ? -r.total : r.score).toBeCloseTo(
          Math.max(...possibilities),
        );
        expect(r.lines.reduce((s, l) => s + l.amount, 0)).toBe(r.total);
        expect(r.total).toBeLessThanOrEqual(budget);
        for (const l of r.lines) {
          expect(l.amount % 5).toBe(0);
          if (l.amount) expect(l.amount).toBeGreaterThanOrEqual(10);
        }
      }
    });
  it("handles zero, missing inputs, invalid limits, infeasibility and guard", () => {
    expect(optimize(sample, { ...config, budget: 0 }).total).toBe(0);
    for (const cfg of [
      { ...config, unit: 0 },
      { ...config, min: 30 },
      { ...config, budget: 3 },
      { ...config, unit: 1, budget: 2000000 },
    ])
      expect(() => optimize(sample, cfg)).toThrow();
    expect(() => optimize([], config)).toThrow();
    expect(() => optimize([{ id: "missing", cpa: 10 }], config)).toThrow();
  });
  it("supports 0/1 cases and greedy respects caps", () => {
    for (const algorithm of ["Greedy", "Dynamic programming"]) {
      const r = optimize(sample, { ...config, algorithm, min: 10, max: 10 });
      expect(r.total).toBe(20);
      expect(r.conversions).toBeCloseTo(18);
    }
  });
  it("uses exact per-campaign fixed package costs", () => {
    const cfg = { ...config, packages: "Fixed campaign packages", budget: 25 };
    const r = optimize(sample, cfg);
    expect(r.lines.map((l) => l.amount)).toEqual([10, 15, 0]);
    for (const algorithm of ["Greedy", "Dynamic programming"]) {
      const x = optimize(sample, { ...cfg, algorithm, budget: 20 });
      for (const l of x.lines)
        expect([0, l.originalBudget]).toContain(l.amount);
    }
  });
  it("exhibits a real greedy counterexample", () => {
    const rows = [
      { id: "A", spend: 10, conversions: 10, budget: 15 },
      { id: "B", spend: 10, conversions: 9, budget: 10 },
    ];
    const cfg = { ...config, budget: 20 };
    expect(optimize(rows, cfg).score).toBeGreaterThan(
      optimize(rows, { ...cfg, algorithm: "Greedy" }).score!,
    );
  });
});
describe("lookup, rankings and traces", () => {
  it("agrees across algorithms and deterministic ties", () => {
    const rows = demo(500);
    for (const key of ["roi", "ctr", "cpa", "weighted", "engagement"])
      for (const algorithm of ["Heap top-K", "Quick sort", "Heap sort"])
        expect(rank(rows, key, algorithm).sorted).toEqual(
          rank(rows, key).sorted,
        );
  });
  it("orders heap and queue and finds boundary IDs", () => {
    const h = new Heap<number>((a, b) => a - b),
      q = new Queue<number>();
    [4, 2, 8].forEach((x) => {
      h.push(x);
      q.push(x);
    });
    expect(h.pop()).toBe(2);
    expect(q.shift()).toBe(4);
    expect(binarySearch(["A", "B"], "B")).toBe(1);
    expect(binarySearch([], "A")).toBe(-1);
  });
  it("handles absent and zero-denominator metrics", () => {
    expect(metric({ id: "a", spend: 0, revenue: 2 }, "roi")).toBeUndefined();
    expect(rank([{ id: "a" }]).eligible).toBe(0);
    expect(() => validate({ id: "a", start: "2025-02-30" })).toThrow();
  });
  it("traces all modes and finds the target", () => {
    for (const m of modes)
      expect(trace(m, [4, 9, 1], 9).length).toBeGreaterThan(1);
    expect(trace("Binary search", [4, 9, 1], 9).at(-1)?.note).toMatch(/Found/);
  });
});
describe("CSV integration", () => {
  it("preserves quotes and CRLF across boundaries", () => {
    const p = new CsvReader();
    p.feed('"a');
    p.feed('""b",x');
    expect(p.feed("\r")).toEqual([['a"b', "x"]]);
    expect(p.feed("\n", true)).toEqual([]);
  });
  it("maps acquisition cost separately, skips or rejects invalid rows", async () => {
    const file = new Blob([
      "Campaign_ID,Acquisition_Cost,Clicks\na,10,3\na,20,4\nb,8,\nc,-2,8",
    ]);
    const map = mapping(["Campaign_ID", "Acquisition_Cost", "Clicks"]);
    const r = await importCsv(file, map, true, () => {});
    expect(r.rows).toHaveLength(2);
    expect(r.rows?.[0].spend).toBeUndefined();
    expect(r.duplicates).toBe(1);
    expect(r.invalid).toBe(2);
    expect(r.missing).toBe(1);
    await expect(importCsv(file, map, false, () => {})).rejects.toThrow(
      /Duplicate/,
    );
    await expect(
      importCsv(new Blob([]), map, false, () => {}),
    ).rejects.toThrow();
  });
  it("imports and ranks 200,000 distinct records", async () => {
    const f = new Blob([
      "id,roi\n" +
        Array.from({ length: 200000 }, (_, i) => "id-" + i + "," + i).join(
          "\n",
        ),
    ]);
    const r = await importCsv(f, ["id", "roi"], false, () => {});
    expect(r.rows).toHaveLength(200000);
    expect(rank(r.rows!, "roi", "Heap top-K", 1).sorted[0].score).toBe(199999);
  });
});
