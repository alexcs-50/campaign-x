"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
} from "recharts";
import {
  Wallet,
  MousePointer2,
  Target,
  TrendingUp,
  SlidersHorizontal,
  Download,
  Layers3,
} from "lucide-react";
import { useWorkspace } from "./workspace";
import { Title, Tile, Table, Select } from "./common";
import { csv, money, number, percent } from "./data";
import {
  average,
  total,
  groups,
  timeline as aggregateTime,
} from "../lib/analytics";
import { metric, ratio, type Campaign } from "../lib/model";
import { heapSort } from "../lib/structures";
const colors = [
  "#4771fc",
  "#72c9bc",
  "#9d93ee",
  "#ffbb77",
  "#85a9fa",
  "#f29dba",
];
const tip = {
  background: "#172338",
  border: "none",
  borderRadius: 10,
  color: "white",
};
export function Dashboard({ analytics = false }: { analytics?: boolean }) {
  const { data } = useWorkspace(),
    [open, show] = useState(false),
    [filters, setFilters] = useState<Record<string, string>>({}),
    [measure, measureTo] = useState("Spend");
  const dimensions = ["channel", "type", "location", "segment"] as const;
  const rows = useMemo(
    () =>
      data.rows.filter((c) =>
        Object.entries(filters).every(
          ([k, v]) =>
            !v ||
            (k === "from"
              ? (c.start ?? "") >= v
              : k === "to"
                ? !!c.start && c.start <= v
                : c[k as keyof Campaign] === v),
        ),
      ),
    [data.rows, filters],
  );
  const agg = useMemo(() => {
    const channels = groups(rows, "channel").sort(
        (a, b) => (b.spend ?? 0) - (a.spend ?? 0),
      ),
      timeline = aggregateTime(rows),
      top = heapSort(
        rows.filter((c) => metric(c, "roi") !== undefined),
        (a, b) =>
          metric(b, "roi")! - metric(a, "roi")! || a.id.localeCompare(b.id),
        5,
      );
    return {
      channels,
      timeline,
      top,
      spend: total(rows, "spend"),
      conversions: total(rows, "conversions"),
      clicks: total(rows, "clicks"),
      impressions: total(rows, "impressions"),
      roi: average(rows, "roi"),
    };
  }, [rows]);
  const {
      channels,
      timeline,
      top,
      spend,
      conversions,
      clicks,
      impressions,
      roi,
    } = agg,
    key = measure.toLowerCase() as "spend" | "revenue" | "conversions";
  const filter = (k: string, v: string) => setFilters({ ...filters, [k]: v });
  return (
    <>
      <Title
        eyebrow="Campaign intelligence"
        title={analytics ? "Campaign analytics" : "Workspace overview"}
        desc={
          analytics
            ? "Explore campaign efficiency, channel mix and conversion trends."
            : "Track performance and plan your next budget allocation."
        }
      >
        <button onClick={() => show(!open)}>
          <SlidersHorizontal size={16} />
          Filters{Object.values(filters).filter(Boolean).length || ""}
        </button>
        <Link className="btn primary" href="/optimizer">
          <Target size={16} />
          Open optimizer
        </Link>
      </Title>
      {open && (
        <section className="panel formgrid">
          {dimensions.map((k) => (
            <Select
              key={k}
              label={k}
              value={filters[k] || "All"}
              options={[
                "All",
                ...new Set(
                  data.rows.map((c) => c[k]).filter((s): s is string => !!s),
                ),
              ]}
              onChange={(v) => filter(k, v === "All" ? "" : v)}
            />
          ))}
          {["from", "to"].map((k) => (
            <label key={k}>
              {k}
              <input
                type="date"
                value={filters[k] || ""}
                onChange={(e) => filter(k, e.target.value)}
              />
            </label>
          ))}
          <button onClick={() => setFilters({})}>Clear filters</button>
        </section>
      )}
      <div className="tiles">
        <Tile
          label="Marketing spend"
          value={money(spend)}
          detail="Recorded campaign spend"
          icon={<Wallet size={17} />}
        />
        <Tile
          label="Total conversions"
          value={number(conversions)}
          detail="Recorded conversion events"
          icon={<Target size={17} />}
        />
        <Tile
          label="Average ROI"
          value={percent(roi)}
          detail="Mean of available campaign ROI"
          icon={<TrendingUp size={17} />}
        />
        <Tile
          label="Click-through rate"
          value={percent(
            ratio(
              total(
                rows.filter((c) => c.impressions !== undefined),
                "clicks",
              ),
              total(
                rows.filter((c) => c.clicks !== undefined),
                "impressions",
              ),
            ),
          )}
          detail="Clicks per recorded impression"
          icon={<MousePointer2 size={17} />}
        />
      </div>
      <div className="chartgrid">
        <section className="chartdark">
          <div className="charthead">
            <div>
              <small>Performance timeline</small>
              <h2>
                {measure === "Spend" ? "Marketing spend" : measure} over time
              </h2>
            </div>
            <select
              aria-label="Timeline metric"
              value={measure}
              onChange={(e) => measureTo(e.target.value)}
            >
              {["Spend", "Revenue", "Conversions"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="chartbox">
            <ResponsiveContainer>
              <AreaChart
                data={timeline}
                margin={{ left: 0, right: 12, top: 15, bottom: 5 }}
              >
                <defs>
                  <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#adf1b6" stopOpacity={0.37} />
                    <stop offset="100%" stopColor="#adf1b6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="#384554"
                  strokeDasharray="3 5"
                />
                <XAxis
                  dataKey="name"
                  tickFormatter={(s) => s.slice(5)}
                  minTickGap={32}
                  stroke="#aeb8c7"
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  width={48}
                  stroke="#aeb8c7"
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip contentStyle={tip} />
                <Area
                  dataKey={key}
                  type="monotone"
                  stroke="#adf1b6"
                  strokeWidth={2.5}
                  fill="url(#fill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel channel">
          <small className="eyebrow">Channel breakdown</small>
          <h2>Spend by channel</h2>
          <div className="donut">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={channels}
                  dataKey="spend"
                  nameKey="name"
                  innerRadius="69%"
                  outerRadius="96%"
                  stroke="none"
                  paddingAngle={2}
                  isAnimationActive={false}
                >
                  {channels.map((c, i) => (
                    <Cell key={c.name} fill={colors[i % 6]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tip} itemStyle={{ color: "white" }} />
              </PieChart>
            </ResponsiveContainer>
            <b>
              {channels.length}
              <small>channels</small>
            </b>
          </div>
          <div>
            {channels.slice(0, 6).map((c, i) => (
              <div className="legend" key={c.name}>
                <i style={{ background: colors[i % 6] }} />
                {c.name}
                <b>{percent(ratio(c.spend, spend))}</b>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel">
        <div className="charthead">
          <div>
            <small className="eyebrow">Campaign ranking</small>
            <h2>Top performers</h2>
          </div>
          <Link className="btn" href="/ranking">
            <Layers3 size={15} />
            View ranking
          </Link>
        </div>
        <Table
          headers={["Campaign", "Channel", "Spend", "Conversions", "ROI"]}
          rows={top.map((c) => [
            c.name ?? c.id,
            c.channel ?? "—",
            money(c.spend),
            number(c.conversions),
            <span key="roi" className="pill">
              {percent(metric(c, "roi"))}
            </span>,
          ])}
        />
      </section>
      <div className="tiles">
        <Tile
          label="Campaigns"
          value={number(rows.length)}
          detail="In the current view"
        />
        <Tile
          label="Impressions"
          value={number(impressions)}
          detail="Recorded impressions"
        />
        <Tile label="Clicks" value={number(clicks)} detail="Recorded clicks" />
        <Tile
          label="Acquisition cost"
          value={money(
            ratio(
              total(
                rows.filter((c) => c.conversions !== undefined),
                "spend",
              ),
              total(
                rows.filter((c) => c.spend !== undefined),
                "conversions",
              ),
            ),
          )}
          detail="Spend per conversion"
        />
      </div>
      <section className="panel">
        <h2>Estimated optimization potential</h2>
        <p>
          {!Object.values(filters).some(Boolean) && data.runs[0]
            ? "Latest plan improvement over proportional historical spend: " +
              percent(data.runs[0].result.improvement)
            : "Run the optimizer on the active dataset to compare projected outcomes with the historical spend mix."}
        </p>
      </section>
      <div className="duo">
        {(["conversions", "roi", "budget"] as const).map((k) => (
          <section className="panel" key={k}>
            <h2>
              {
                {
                  conversions: "Conversion trend",
                  roi: "ROI by channel",
                  budget: "Budget distribution",
                }[k]
              }
            </h2>
            <div className="shortchart">
              <ResponsiveContainer>
                <BarChart data={k === "conversions" ? timeline : channels}>
                  <XAxis
                    dataKey="name"
                    minTickGap={28}
                    tickFormatter={(s) =>
                      k === "conversions" ? s.slice(5) : s
                    }
                    fontSize={11}
                  />
                  <YAxis
                    width={45}
                    tickFormatter={(v) =>
                      k === "roi" ? percent(v) : number(v)
                    }
                    fontSize={11}
                  />
                  <Tooltip contentStyle={tip} itemStyle={{ color: "white" }} />
                  <Bar
                    dataKey={k}
                    fill={colors[k === "budget" ? 2 : 0]}
                    radius={[3, 3, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        ))}
        <section className="panel">
          <h2>Cost vs. conversions</h2>
          <small>First 500 campaigns with both measurements</small>
          <div className="shortchart">
            <ResponsiveContainer>
              <ScatterChart>
                <XAxis
                  type="number"
                  dataKey="spend"
                  name="Spend"
                  fontSize={11}
                />
                <YAxis
                  type="number"
                  dataKey="conversions"
                  name="Conversions"
                  width={40}
                  fontSize={11}
                />
                <Tooltip contentStyle={tip} />
                <Scatter
                  data={rows
                    .filter(
                      (c) =>
                        c.spend !== undefined && c.conversions !== undefined,
                    )
                    .slice(0, 500)}
                  fill={colors[1]}
                  isAnimationActive={false}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
      <button
        disabled={!rows.length}
        onClick={() => csv("filtered-campaigns", rows)}
      >
        <Download size={15} />
        Export filtered data
      </button>
    </>
  );
}
