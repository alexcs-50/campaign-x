import { metric, type Campaign } from "./model.ts";
import { heapSort, quickSort, mergeSort } from "./structures.ts";
export function rank(
  rows: Campaign[],
  key = "roi",
  algorithm = "Merge sort",
  k = 10,
  weight = 0.5,
) {
  if (!Number.isFinite(weight) || weight < 0 || weight > 1)
    throw Error("Weight must be between 0 and 1");
  const start = performance.now(),
    raw = rows.map((c) => ({
      c,
      r: metric(c, "roi"),
      e: metric(c, "engagement"),
    }));
  let rmin = Infinity,
    rmax = -Infinity,
    emin = Infinity,
    emax = -Infinity;
  for (const { r, e } of raw) {
    if (r !== undefined) {
      rmin = Math.min(rmin, r);
      rmax = Math.max(rmax, r);
    }
    if (e !== undefined) {
      emin = Math.min(emin, e);
      emax = Math.max(emax, e);
    }
  }
  const records = raw.flatMap(({ c, r, e }) => {
    const score =
      key === "weighted"
        ? r !== undefined && e !== undefined
          ? (weight * (r - rmin)) / (rmax - rmin || 1) +
            ((1 - weight) * (e - emin)) / (emax - emin || 1)
          : undefined
        : metric(c, key);
    return score === undefined ? [] : [{ id: c.id, score }];
  });
  const cmp = (a: (typeof records)[number], b: typeof a) =>
    (key === "cpa" ? a.score - b.score : b.score - a.score) ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const sorted =
    algorithm === "Quick sort"
      ? quickSort(records, cmp)
      : algorithm.includes("Heap")
        ? heapSort(
            records,
            cmp,
            algorithm === "Heap top-K" ? k : records.length,
          )
        : mergeSort(records, cmp);
  return {
    sorted: sorted.slice(0, k),
    ms: performance.now() - start,
    processed: rows.length,
    eligible: records.length,
  };
}
