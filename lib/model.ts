export type Campaign = {
  id: string;
  name?: string;
  company?: string;
  type?: string;
  channel?: string;
  audience?: string;
  duration?: string;
  budget?: number;
  spend?: number;
  impressions?: number;
  clicks?: number;
  conversions?: number;
  revenue?: number;
  roi?: number;
  rate?: number;
  cpa?: number;
  engagement?: number;
  location?: string;
  segment?: string;
  status?: string;
  start?: string;
  end?: string;
  language?: string;
};
export const fields: (keyof Campaign)[] = [
  "id",
  "name",
  "company",
  "type",
  "channel",
  "audience",
  "duration",
  "budget",
  "spend",
  "impressions",
  "clicks",
  "conversions",
  "revenue",
  "roi",
  "rate",
  "cpa",
  "engagement",
  "location",
  "segment",
  "status",
  "start",
  "end",
  "language",
];
export const numeric = [
  "budget",
  "spend",
  "impressions",
  "clicks",
  "conversions",
  "revenue",
  "roi",
  "rate",
  "cpa",
  "engagement",
];
export function ratio(a: number | undefined, b: number | undefined) {
  return a !== undefined && b !== undefined && b > 0 ? a / b : undefined;
}
export function metric(c: Campaign, key: string): number | undefined {
  if (key === "ctr") return ratio(c.clicks, c.impressions);
  if (key === "rate") return c.rate ?? ratio(c.conversions, c.clicks);
  if (key === "cpa") return c.cpa ?? ratio(c.spend, c.conversions);
  if (key === "roi")
    return (
      c.roi ??
      (c.revenue !== undefined && c.spend ? c.revenue / c.spend - 1 : undefined)
    );
  const value = c[key as keyof Campaign];
  return typeof value === "number" ? value : undefined;
}
export function validate(raw: Record<string, unknown>): Campaign {
  const out: Record<string, string | number> = {};
  for (const k of fields) {
    const value = String(raw[k] ?? "").trim();
    if (!value) continue;
    if (numeric.includes(k)) {
      const n = Number(value.replace(/[₹$,]/g, ""));
      if (
        !Number.isFinite(n) ||
        (k !== "roi" && n < 0) ||
        (["clicks", "impressions", "conversions"].includes(k) &&
          !Number.isSafeInteger(n))
      )
        throw Error("Invalid " + k);
      if (k === "rate" && n > 1)
        throw Error("Conversion rate must be a fraction between 0 and 1");
      out[k] = n;
    } else if (k === "start" || k === "end") {
      if (
        !/^\d{4}-\d\d-\d\d$/.test(value) ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value
      )
        throw Error("Use YYYY-MM-DD for " + k);
      out[k] = value;
    } else out[k] = value;
  }
  if (!out.id) throw Error("Campaign ID is required");
  if (out.start && out.end && out.end < out.start)
    throw Error("End date precedes start date");
  return out as Campaign;
}
export const channels = [
  "Paid search",
  "Paid social",
  "Email",
  "Display",
  "Organic",
];
export function demo(size = 60): Campaign[] {
  let seed = 9157;
  const rng = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: size }, (_, i) => {
    const channel = channels[i % 5],
      spend = Math.round(800 + rng() * 4200),
      impressions = Math.round(12000 + rng() * 80000),
      clicks = Math.round(impressions * (0.018 + rng() * 0.045)),
      conversions = Math.round(clicks * (0.012 + rng() * 0.046)),
      revenue = Math.round(spend * (1.1 + rng() * 3.1));
    const start = new Date(Date.UTC(2026, 8, 1 + (i % 76)))
      .toISOString()
      .slice(0, 10);
    return {
      id: "CX-" + String(i + 1).padStart(6, "0"),
      name:
        [
          "Festival launch",
          "Creator collection",
          "Member rewards",
          "Autumn essentials",
          "Brand discovery",
          "Weekend edit",
        ][Math.floor(i / 5) % 6] +
        " · " +
        channel,
      company: "Kalnexis",
      channel,
      type: i % 2 ? "Acquisition" : "Retention",
      location: ["Delhi", "Noida", "Patna"][i % 3],
      segment: i % 2 ? "Returning" : "New",
      status: i % 9 ? "Active" : "Paused",
      start,
      budget: Math.ceil(spend / 500) * 500 + 500,
      spend,
      impressions,
      clicks,
      conversions,
      revenue,
      engagement: Math.round(40 + rng() * 60),
    };
  });
}
