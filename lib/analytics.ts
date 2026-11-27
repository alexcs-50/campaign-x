import { metric, type Campaign } from "./model.ts";
export function total(rows: Campaign[], k: keyof Campaign) {
  let n = 0,
    sum = 0;
  for (const c of rows) {
    const v = c[k];
    if (typeof v === "number") {
      n++;
      sum += v;
    }
  }
  return n ? sum : undefined;
}
export function average(rows: Campaign[], k: string) {
  let sum = 0,
    n = 0;
  for (const c of rows) {
    const v = metric(c, k);
    if (v !== undefined) {
      sum += v;
      n++;
    }
  }
  return n ? sum / n : undefined;
}
export function groups(rows: Campaign[], key: "channel" | "start") {
  const g = new Map<string, Campaign[]>();
  for (const c of rows) {
    const k = c[key] ?? "Unknown";
    if (!g.has(k)) g.set(k, []);
    g.get(k)!.push(c);
  }
  return Array.from(g, ([name, list]) => ({
    name,
    spend: total(list, "spend"),
    budget: total(list, "budget"),
    conversions: total(list, "conversions"),
    revenue: total(list, "revenue"),
    roi: average(list, "roi"),
    count: list.length,
  }));
}
/** Aggregate ordered dates into at most 120 chronological buckets for chart rendering. */
export function timeline(rows: Campaign[]) {
  const byDate = groups(rows, "start")
    .filter((g) => g.name !== "Unknown")
    .sort((a, b) => a.name.localeCompare(b.name));
  const step = Math.ceil(byDate.length / 120);
  if (step <= 1) return byDate;
  const out = [];
  for (let i = 0; i < byDate.length; i += step) {
    const block = byDate.slice(i, i + step);
    const sum = (key: "spend" | "revenue" | "conversions") => {
      const recorded = block.flatMap((x) =>
        x[key] === undefined ? [] : [x[key]!],
      );
      return recorded.length ? recorded.reduce((a, b) => a + b, 0) : undefined;
    };
    out.push({
      name: block[0].name + " – " + block[block.length - 1].name,
      spend: sum("spend"),
      revenue: sum("revenue"),
      conversions: sum("conversions"),
    });
  }
  return out;
}
