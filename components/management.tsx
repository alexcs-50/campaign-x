"use client";
import { useEffect, useMemo, useState } from "react";
import { useWorkspace } from "./workspace";
import { Title, Select, Notice, Table } from "./common";
import { csv, number, money, percent } from "./data";
import { groups, average } from "../lib/analytics";
import { metric } from "../lib/model";
import { trace, modes } from "../lib/traces";
const teach: Record<string, [string, string]> = {
  "Max heap": [
    "append x → while child > parent: swap",
    "O(log n) per insertion · O(n) storage",
  ],
  "Min heap": [
    "append x → while child < parent: swap",
    "O(log n) per insertion · O(n) storage",
  ],
  "Priority queue": [
    "push by priority → pop root → sift replacement down",
    "O(log n) push / pop · O(n) storage",
  ],
  "Array sorting": [
    "for each new item: swap left while previous > current",
    "Insertion sort · O(n²) time · O(1) auxiliary space",
  ],
  "Binary search": [
    "mid = floor((low + high) / 2) → compare → halve interval",
    "O(log n) search after sorting · O(1) search space",
  ],
  "DP table": [
    "next[w] = max(prev[w], prev[w − cost] + value)",
    "0/1 knapsack · O(nW) time · O(W) rolling scores",
  ],
  "Greedy allocation": [
    "sort by benefit per unit → fund next campaign up to cap",
    "O(n log n) time · O(n) storage",
  ],
};
export function Visualizer() {
  const [mode, choose] = useState(modes[0]),
    [input, edit] = useState("7, 3, 9, 2, 5, 8"),
    [target, setTarget] = useState(5),
    [speed, setSpeed] = useState(400),
    [step, go] = useState(0),
    [playing, play] = useState(false);
  const values = useMemo(
      () => input.split(",").map((s) => (s.trim() ? Number(s) : NaN)),
      [input],
    ),
    valid =
      values.length <= 12 &&
      values.every((v) => Number.isInteger(v) && v >= 0 && v <= 99);
  const frames = useMemo(
      () => (valid ? trace(mode, values, target) : []),
      [mode, values, target, valid],
    ),
    frame = frames[step];
  useEffect(() => {
    if (!playing || step >= frames.length - 1) return;
    const t = setTimeout(() => go(step + 1), speed);
    return () => clearTimeout(t);
  }, [playing, step, speed, frames.length]);
  function reset() {
    go(0);
    play(false);
  }
  return (
    <>
      <Title
        eyebrow="Optimization lab"
        title="Structure visualizer"
        desc="Follow actual comparisons, decisions and swaps on a small editable input."
      />
      <section className="panel">
        <div className="toolbar">
          <Select
            label="Visualization"
            value={mode}
            options={modes}
            onChange={(s) => {
              choose(s);
              reset();
            }}
          />
          <label>
            Values · up to 12 integers
            <input
              value={input}
              onChange={(e) => {
                edit(e.target.value);
                reset();
              }}
            />
          </label>
          {mode === "Binary search" && (
            <label>
              Target
              <input
                type="number"
                value={target}
                onChange={(e) => {
                  setTarget(+e.target.value);
                  reset();
                }}
              />
            </label>
          )}
          <label>
            Milliseconds per step
            <input
              type="number"
              min={50}
              max={2000}
              value={speed}
              onChange={(e) =>
                setSpeed(Math.max(50, Math.min(2000, +e.target.value)))
              }
            />
          </label>
        </div>
        {!valid ? (
          <Notice text="Enter 1–12 comma-separated integers from 0 to 99." />
        ) : (
          <>
            <div className="trace">
              {frame?.values.map((v, i) => (
                <div
                  className={frame.active.includes(i) ? "active" : ""}
                  key={i}
                >
                  <b>{v}</b>
                  <small>
                    {mode === "DP table" ? "capacity " : ""}
                    {i}
                  </small>
                </div>
              ))}
            </div>
            <p aria-live="polite">{frame?.note}</p>
            <div className="actions">
              <button
                onClick={() => {
                  if (step === frames.length - 1) go(0);
                  play(!playing || step === frames.length - 1);
                }}
              >
                {playing && step < frames.length - 1 ? "Pause" : "Play"}
              </button>
              <button
                disabled={step >= frames.length - 1}
                onClick={() => {
                  play(false);
                  go(step + 1);
                }}
              >
                Step
              </button>
              <button onClick={reset}>Reset</button>
              <small>
                {step + 1} / {frames.length}
              </small>
            </div>
          </>
        )}
        <hr />
        <code>{teach[mode][0]}</code>
        <p>{teach[mode][1]}</p>
      </section>
    </>
  );
}
export function Management({ page }: { page: string }) {
  const { data, dark, toggle } = useWorkspace(),
    [report, choose] = useState("Campaign performance"),
    [pg, go] = useState(0);
  const reportData = useMemo((): Record<
    string,
    string | number | null | undefined
  >[] => {
    if (page !== "reports") return [];
    if (report === "Campaign performance")
      return data.rows.map((c) => ({
        id: c.id,
        campaign: c.name,
        channel: c.channel,
        spend: c.spend,
        conversions: c.conversions,
        revenue: c.revenue,
        roi: metric(c, "roi"),
      }));
    if (report === "Channel performance") return groups(data.rows, "channel");
    if (report === "Budget optimization")
      return data.runs[0]?.result.lines ?? [];
    if (report === "Algorithm comparison")
      return data.benchmark.map((b) => ({
        algorithm: b.algorithm,
        records: b.processed,
        ms: b.ms,
        best: b.sorted[0]?.id,
      }));
    return data.scenarios.map((r, i) => ({
      scenario: i ? "B" : "A",
      algorithm: r.cfg.algorithm,
      budget: r.cfg.budget,
      allocated: r.result.total,
      estimatedConversions: r.result.conversions,
      estimatedProfit: r.result.profit,
      estimatedRevenue: r.result.revenue,
      objective: r.cfg.objective,
    }));
  }, [page, report, data]);
  if (page === "reports") {
    const keys = Object.keys(reportData[0] ?? {});
    return (
      <>
        <Title
          eyebrow="Management"
          title="Reports"
          desc="Export measured performance and saved planning results."
        />
        <section className="panel">
          <div className="toolbar">
            <Select
              label="Report"
              value={report}
              options={[
                "Campaign performance",
                "Budget optimization",
                "Algorithm comparison",
                "Channel performance",
                "Scenario comparison",
              ]}
              onChange={(v) => {
                choose(v);
                go(0);
              }}
            />
            <button
              disabled={!reportData.length}
              onClick={() => csv(report, reportData)}
            >
              Export full CSV
            </button>
            <button disabled={!reportData.length} onClick={() => print()}>
              Print current page / PDF
            </button>
          </div>
          <h2>{report}</h2>
          <p>
            {number(reportData.length)} records · Page {pg + 1}{" "}
            · ROI values are fractions
          </p>
          <Table
            headers={keys}
            rows={reportData
              .slice(pg * 40, pg * 40 + 40)
              .map((r) =>
                keys.map((k) =>
                  typeof r[k] === "number"
                    ? number(r[k] as number)
                    : (r[k] ?? "—"),
                ),
              )}
          />
          {!reportData.length && (
            <p>Generate the corresponding analysis to populate this report.</p>
          )}
          <div className="pager">
            <button disabled={!pg} onClick={() => go(pg - 1)}>
              Previous
            </button>
            <button
              disabled={(pg + 1) * 40 >= reportData.length}
              onClick={() => go(pg + 1)}
            >
              Next
            </button>
          </div>
        </section>
      </>
    );
  }
  if (page === "history")
    return (
      <>
        <Title
          eyebrow="Optimization lab"
          title="Execution history"
          desc="The twelve most recent allocation runs for this dataset."
        />
        <section className="panel">
          <Table
            headers={[
              "Executed",
              "Algorithm",
              "Objective",
              "Allocated",
              "Est. conversions",
              "Time (ms)",
              "Result",
            ]}
            rows={data.runs.map((r) => [
              new Date(r.when).toLocaleString(),
              r.cfg.algorithm,
              r.cfg.objective,
              money(r.result.total),
              number(r.result.conversions),
              r.result.ms.toFixed(2),
              <button
                key={r.when}
                onClick={() => csv("allocation-history", r.result.lines)}
              >
                Export
              </button>,
            ])}
          />
        </section>
      </>
    );
  if (page === "settings")
    return (
      <>
        <Title
          eyebrow="Management"
          title="Settings"
          desc="Personalize this browser workspace."
        />
        <section className="panel">
          <h2>Appearance</h2>
          <p>Current theme · {dark ? "Dark" : "Light"}</p>
          <button onClick={toggle}>
            Switch to {dark ? "light" : "dark"} mode
          </button>
          <hr />
          <h2>Workspace preferences</h2>
          <p>
            Currency uses Indian rupees. Dates use ISO format. Campaign records
            and run history persist in this browser. Export a CSV to keep a
            portable copy.
          </p>
        </section>
      </>
    );
  const ctr = average(data.rows, "ctr"),
    rate = average(data.rows, "rate"),
    alerts = data.rows
      .filter(
        (c) =>
          ctr !== undefined &&
          rate !== undefined &&
          (metric(c, "ctr") ?? 0) > ctr &&
          (metric(c, "rate") ?? Infinity) < rate,
      )
      .slice(0, 3);
  return (
    <>
      <Title
        eyebrow="Technical reference"
        title="ADSA documentation"
        desc="Algorithms, assumptions and interpretation for your project demonstration."
      />
      <section className="panel prose">
        <h2>From campaign data to allocation</h2>
        <p>
          Campaigns are stored as an array in IndexedDB. A hash map indexes
          campaign IDs. Exact ID search uses a sorted index and binary search.
          Text search scans records. Ranking excludes unavailable scores and
          resolves ties by ID.
        </p>
        <h2>Optimization model</h2>
        <p>
          For each campaign choose zero or one funding package. A package costs
          an integer multiple of the allocation unit. Its estimated benefit
          equals allocated spend times historical benefit per rupee. Total cost
          must fit the budget and each package must satisfy its minimum and both
          caps.
        </p>
        <p>
          Greedy uses a priority queue. It is optimal for linear marginal
          returns with equal units and no activation minimum beyond one unit.
          Larger activation minimums can make it a heuristic. Dynamic
          programming maximizes benefit at each exact spend and reconstructs
          decisions in reverse. A single nonzero option per campaign gives 0/1
          knapsack. Target mode finds the least DP spend attaining the target.
        </p>
        <p>
          DP costs O(nWU) time and O(nW) reconstruction space, where W is the
          number of budget units and U the maximum options per campaign. A guard
          limits the state table to 1.5 million cells and 16 million candidate
          transitions.
        </p>
        <h2>Measured, derived and estimated values</h2>
        <p>
          CSV values are supplied measurements. Derived CTR = clicks /
          impressions. Derived ROI = (revenue − spend) / spend. CPA is spend /
          conversions. Missing inputs and zero denominators display a dash.
          Projected profit subtracts advertising spend only. Revenue ranking
          uses historical revenue as a same-spend estimate. Future results
          depend on stable channel performance.
        </p>
        <h2>Rules in the active dataset</h2>
        <p>
          Investigate campaigns above the dataset average CTR ({percent(ctr)})
          with below-average conversion rate ({percent(rate)}).
        </p>
        {alerts.length ? (
          alerts.map((c) => (
            <p key={c.id}>
              <b>{c.name ?? c.id}</b> · CTR {percent(metric(c, "ctr"))} ·
              Conversion rate {percent(metric(c, "rate"))}
            </p>
          ))
        ) : (
          <p>No campaign meets this rule.</p>
        )}
        <h2>Viva walkthrough</h2>
        <p>
          Run ROI ranking, step through a max heap, then compare Greedy and DP
          on identical budgets. Raise the minimum funding threshold to see how
          mutually exclusive packages change the feasible plans.
        </p>
      </section>
    </>
  );
}
