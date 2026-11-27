"use client";
import { useState } from "react";
import { SlidersHorizontal, Play, Download } from "lucide-react";
import { z } from "zod";
import { useWorkspace } from "./workspace";
import { Notice, Title, Select, Table, Tile } from "./common";
import { defaults, type Config } from "../lib/optimizer";
import {
  csv,
  job,
  money,
  number,
  percent,
  type Result,
  type Run,
  type Bench,
} from "./data";
import type { rank } from "../lib/rank";
import { Queue } from "../lib/structures";
import { Button } from "./ui/button";
const algorithms = ["Merge sort", "Quick sort", "Heap sort", "Heap top-K"];
const complexity: Record<string, string> = {
  "Merge sort": "O(n log n) / O(n)",
  "Quick sort": "O(n log n) average, O(n²) worst / O(n) including copy",
  "Heap sort": "O(n log n) / O(n)",
  "Heap top-K": "O(n log k) / O(k) heap",
};
export function Ranking() {
  const { data } = useWorkspace(),
    [key, metric] = useState("roi"),
    [algo, algorithm] = useState(algorithms[0]),
    [k, limit] = useState(10),
    [weight, weigh] = useState(0.6),
    [r, set] = useState<ReturnType<typeof rank> | null>(null),
    [busy, work] = useState(false),
    [msg, say] = useState("");
  const run = async () => {
    work(true);
    say("");
    set(null);
    try {
      z.number().int().min(1).max(1000).parse(k);
      set(
        await job({
          action: "rank",
          rows: data.rows,
          key,
          algorithm: algo,
          k,
          weight,
        }),
      );
    } catch (e) {
      say(String(e));
    } finally {
      work(false);
    }
  };
  const names = new Map(data.rows.map((c) => [c.id, c.name ?? c.id]));
  return (
    <>
      <Title
        eyebrow="Workspace"
        title="Campaign ranking"
        desc="Rank comparable campaigns and inspect the cost of each sorting strategy."
      />
      <section className="panel">
        <div className="toolbar">
          <Select
            label="Ranking metric"
            value={key}
            options={[
              "roi",
              "conversions",
              "ctr",
              "cpa",
              "revenue",
              "engagement",
              "weighted",
            ]}
            onChange={(v) => {
              metric(v);
              set(null);
            }}
          />
          <Select
            label="Sorting algorithm"
            value={algo}
            options={algorithms}
            onChange={(v) => {
              algorithm(v);
              set(null);
            }}
          />
          <label>
            Top K
            <input
              type="number"
              value={k}
              min={1}
              max={1000}
              onChange={(e) => {
                limit(e.target.valueAsNumber);
                set(null);
              }}
            />
          </label>
          {key === "weighted" && (
            <label>
              ROI weight {percent(weight)} · remaining weight to engagement
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={weight}
                onChange={(e) => {
                  weigh(+e.target.value);
                  set(null);
                }}
              />
            </label>
          )}
          <Button disabled={busy} onClick={run}>
            <Play size={15} />
            {busy ? "Ranking…" : "Rank campaigns"}
          </Button>
        </div>
        <Notice text={msg} />
        {r && (
          <>
            <p>
              {r.processed} processed · {r.eligible} comparable ·{" "}
              {r.ms.toFixed(2)} ms · {complexity[algo]}
            </p>
            <Table
              headers={["Rank", "Campaign", "ID", "Score"]}
              rows={r.sorted.map((s, i) => [
                i + 1,
                names.get(s.id),
                s.id,
                ["roi", "ctr"].includes(key)
                  ? percent(s.score)
                  : ["revenue", "cpa"].includes(key)
                    ? money(s.score)
                    : number(s.score),
              ])}
            />
          </>
        )}
      </section>
    </>
  );
}
const objectives = ["Conversions", "Revenue", "Profit", "Target conversions"];
function Controls({
  cfg,
  set,
  channels,
  lockedAlgorithm = false,
}: {
  cfg: Config;
  set: (v: Config) => void;
  channels: string[];
  lockedAlgorithm?: boolean;
}) {
  const setKey = (k: keyof Config, v: number | string | boolean | string[]) =>
    set({ ...cfg, [k]: v });
  return (
    <>
      <div className="formgrid">
        {(
          [
            ["budget", "Available budget (₹)"],
            ["min", "Minimum if funded (₹)"],
            ["max", "Maximum per campaign (₹)"],
            ["unit", "Allocation unit (₹)"],
            ["efficiency", "Conversion efficiency multiplier"],
          ] as const
        ).map(([k, l]) => (
          <label key={k}>
            {l}
            <input
              type="number"
              min={k === "unit" ? 1 : 0}
              step={k === "efficiency" ? 0.05 : 1}
              value={Number.isFinite(cfg[k]) ? cfg[k] : ""}
              onChange={(e) => setKey(k, e.target.valueAsNumber)}
            />
          </label>
        ))}
        <Select
          label="Funding packages"
          value={cfg.packages ?? "Flexible units"}
          options={["Flexible units", "Fixed campaign packages"]}
          onChange={(v) => setKey("packages", v)}
        />
        <Select
          label="Objective"
          value={cfg.objective}
          options={objectives}
          onChange={(v) => setKey("objective", v)}
        />
        {!lockedAlgorithm && (
          <Select
            label="Algorithm"
            value={cfg.algorithm}
            options={["Greedy", "Dynamic programming"]}
            onChange={(v) => setKey("algorithm", v)}
          />
        )}
        {cfg.objective === "Target conversions" && (
          <label>
            Target conversion count
            <input
              type="number"
              min={1}
              value={cfg.target}
              onChange={(e) => setKey("target", +e.target.value)}
            />
          </label>
        )}
      </div>
      <fieldset>
        <legend>Eligible channels · empty selects all</legend>
        <div className="chips">
          {channels.map((ch) => (
            <label className="check" key={ch}>
              <input
                type="checkbox"
                checked={cfg.channels.includes(ch)}
                onChange={(e) =>
                  setKey(
                    "channels",
                    e.target.checked
                      ? [...cfg.channels, ch]
                      : cfg.channels.filter((v) => v !== ch),
                  )
                }
              />
              {ch}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="check">
        <input
          type="checkbox"
          checked={cfg.active}
          onChange={(e) => setKey("active", e.target.checked)}
        />
        Only campaigns marked Active
      </label>
    </>
  );
}
function Summary({ r }: { r: Result }) {
  const funded = r.lines.filter((l) => l.amount > 0),
    [page, go] = useState(0);
  return (
    <>
      <div className="tiles">
        <Tile
          label="Allocated budget"
          value={money(r.total)}
          detail={money(r.remaining) + " available"}
        />
        <Tile
          label="Est. conversions"
          value={number(r.conversions)}
          detail="Linear response estimate"
        />
        <Tile
          label="Est. revenue"
          value={money(r.revenue)}
          detail={"Est. profit " + money(r.profit)}
        />
        <Tile
          label="Est. ROI"
          value={percent(r.roi)}
          detail={percent(r.improvement) + " objective lift vs. baseline"}
        />
      </div>
      <section className="panel">
        <div className="charthead">
          <div>
            <small className="eyebrow">{r.algorithm}</small>
            <h2>Allocation recommendations</h2>
          </div>
          <button onClick={() => csv("allocation", r.lines)}>
            <Download size={15} />
            Export all
          </button>
        </div>
        <p>
          {funded.length} funded · {r.ms.toFixed(2)} ms. Lift compares the
          estimated objective with historical spend shares at the same allocated
          total. Historical shares may exceed new caps.
        </p>
        <Table
          headers={[
            "Campaign",
            "Original budget",
            "Historical spend",
            "Recommended",
            "Est. conversions",
            "Est. revenue",
          ]}
          rows={r.lines
            .slice(page * 20, page * 20 + 20)
            .map((l) => [
              l.name,
              money(l.originalBudget),
              money(l.original),
              money(l.amount),
              number(l.conversions),
              money(l.revenue),
            ])}
        />
        <div className="pager">
          <button disabled={!page} onClick={() => go(page - 1)}>
            Previous
          </button>
          <button
            disabled={(page + 1) * 20 >= r.lines.length}
            onClick={() => go(page + 1)}
          >
            Next
          </button>
        </div>
        <h3>Allocation rationale</h3>
        {funded.slice(0, 3).map((l) => (
          <p key={l.id}>
            {l.name} receives {money(l.amount)}. Its historical rates imply{" "}
            {number(l.conversions)} conversions and {money(l.revenue)} revenue
            at this allocation.
          </p>
        ))}
        {r.remaining > 0 && (
          <p>
            {money(r.remaining)} remains after applying campaign caps, funding
            increments, and the selected objective.
          </p>
        )}
      </section>
    </>
  );
}
export function Optimizer({
  scenario = false,
  benchmark = false,
}: {
  scenario?: boolean;
  benchmark?: boolean;
}) {
  const { data, save, notify } = useWorkspace(),
    [a, setA] = useState<Config>(
      () =>
        (scenario ? data.scenarios[0] : data.runs[0])?.cfg ?? { ...defaults },
    ),
    [b, setB] = useState<Config>(
      () =>
        data.scenarios[1]?.cfg ?? {
          ...defaults,
          budget: 25000,
          algorithm: "Dynamic programming",
        },
    ),
    [busy, work] = useState(false),
    [msg, say] = useState(""),
    [result, setResult] = useState<Run[]>(() =>
      benchmark ? [] : scenario ? data.scenarios : data.runs.slice(0, 1),
    );
  const channels = [
    ...new Set(data.rows.map((c) => c.channel).filter((v): v is string => !!v)),
  ];
  const run = async () => {
    work(true);
    say("");
    try {
      const configs = benchmark
          ? [
              { ...a, algorithm: "Greedy" },
              { ...a, algorithm: "Dynamic programming" },
            ]
          : scenario
            ? [a, { ...b, objective: a.objective, target: a.target }]
            : [a],
        list: Run[] = [];
      const pending = new Queue<Config>();
      configs.forEach((cfg) => pending.push(cfg));
      for (let cfg = pending.shift(); cfg; cfg = pending.shift()) {
        const result = await job<Result>({
          action: "optimize",
          rows: data.rows,
          cfg,
        });
        list.push({ result, cfg, when: new Date().toISOString() });
      }
      await save({
        ...data,
        runs: [...list, ...data.runs].slice(0, 12),
        scenarios: scenario ? list : data.scenarios,
      });
      setResult(list);
      notify(scenario ? "Scenario comparison saved" : "Allocation plan saved");
    } catch (e) {
      say(String(e));
      setResult([]);
    } finally {
      work(false);
    }
  };
  return (
    <>
      <Title
        eyebrow="Budget planning"
        title={
          benchmark
            ? "Compare allocation algorithms"
            : scenario
              ? "Scenario simulator"
              : "Budget optimizer"
        }
        desc={
          scenario
            ? "Compare two plans against the same campaign data and objective."
            : "Allocate your marketing budget using historical campaign efficiency."
        }
      />
      <fieldset className="plain" disabled={busy}>
        <div className={scenario ? "duo" : ""}>
          {(scenario && !benchmark ? [a, b] : [a]).map((cfg, i) => (
            <section key={i} className="panel">
              <div className="sectionicon">
                <SlidersHorizontal size={18} />
                <h2>
                  {scenario
                    ? "Scenario " + (i ? "B" : "A")
                    : "Allocation settings"}
                </h2>
              </div>
              {scenario && (
                <label>
                  Budget slider
                  <input
                    aria-label={
                      "Scenario " + (i ? "B" : "A") + " budget slider"
                    }
                    type="range"
                    min={0}
                    max={Math.max(100000, cfg.budget || 0)}
                    step={500}
                    value={cfg.budget || 0}
                    onChange={(e) => {
                      (i ? setB : setA)({ ...cfg, budget: +e.target.value });
                      setResult([]);
                    }}
                  />
                </label>
              )}
              <Controls
                cfg={cfg}
                channels={channels}
                lockedAlgorithm={benchmark}
                set={(v) => {
                  if (scenario) {
                    setA(
                      i
                        ? { ...a, objective: v.objective, target: v.target }
                        : v,
                    );
                    setB(
                      i
                        ? v
                        : { ...b, objective: v.objective, target: v.target },
                    );
                  } else setA(v);
                  setResult([]);
                }}
              />
            </section>
          ))}
        </div>
      </fieldset>
      <Button disabled={busy} onClick={run}>
        <Play size={16} />
        {busy
          ? "Computing allocations…"
          : scenario
            ? "Compare scenarios"
            : "Optimize budget"}
      </Button>
      <Notice text={msg} />
      {scenario && result.length === 2 ? (
        <section className="panel">
          <h2>Scenario comparison</h2>
          <Table
            headers={["Measure", "Scenario A", "Scenario B"]}
            rows={[
              ["Algorithm", ...result.map((r) => r.cfg.algorithm)],
              [
                "Records (eligible)",
                ...result.map((r) => number(r.result.lines.length)),
              ],
              [
                "Computation time",
                ...result.map((r) => r.result.ms.toFixed(2) + " ms"),
              ],
              ["Budget", ...result.map((r) => money(r.cfg.budget))],
              ["Allocated", ...result.map((r) => money(r.result.total))],
              ["Remaining", ...result.map((r) => money(r.result.remaining))],
              [
                "Est. conversions",
                ...result.map((r) => number(r.result.conversions)),
              ],
              ["Est. revenue", ...result.map((r) => money(r.result.revenue))],
              ["Est. profit", ...result.map((r) => money(r.result.profit))],
              ["Est. ROI", ...result.map((r) => percent(r.result.roi))],
            ]}
          />
          <h3>Budget utilization</h3>
          {result.map((r, i) => (
            <label key={i}>
              Scenario {i ? "B" : "A"} ·{" "}
              {percent(r.result.total / (r.cfg.budget || 1))}
              <meter min={0} max={r.cfg.budget || 1} value={r.result.total} />
            </label>
          ))}
        </section>
      ) : (
        result[0] && <Summary key={result[0].when} r={result[0].result} />
      )}
    </>
  );
}
export function Laboratory() {
  const { data, save } = useWorkspace(),
    [size, choose] = useState("1000"),
    [busy, work] = useState(false),
    [msg, say] = useState(""),
    [compare, show] = useState(false);
  const run = async () => {
    work(true);
    say("");
    try {
      const benchmark = await job<Bench[]>({
        action: "benchmark",
        size: +size,
      });
      await save({ ...data, benchmark });
    } catch (e) {
      say(String(e));
    } finally {
      work(false);
    }
  };
  return (
    <>
      <Title
        eyebrow="Optimization lab"
        title="Algorithm comparison"
        desc="Measure execution time on identical deterministic inputs."
      />
      <section className="panel">
        <div className="toolbar">
          <Select
            label="Synthetic benchmark size"
            value={size}
            options={["100", "1000", "10000", "100000", "200000"]}
            onChange={choose}
          />
          <Button disabled={busy} onClick={run}>
            {busy ? "Benchmarking…" : "Run ranking benchmark"}
          </Button>
        </div>
        <Notice text={msg} />
        <Table
          headers={[
            "Algorithm",
            "Input size",
            "Time (ms)",
            "Time / auxiliary space",
            "Best campaign",
          ]}
          rows={data.benchmark.map((b) => [
            b.algorithm,
            number(b.processed),
            b.ms.toFixed(2),
            complexity[b.algorithm],
            b.sorted[0]?.id ?? "—",
          ])}
        />
        <p>
          Times include scoring and sorting inside the worker. All algorithms
          return the same top 10 using campaign ID for ties.
        </p>
      </section>
      <section className="panel">
        <h2>Optimization quality comparison</h2>
        <p>
          Compare Greedy and DP using matching budgets, units and eligibility.
          Both algorithms use the same settings below.
        </p>
        <button onClick={() => show(!compare)}>
          {compare ? "Close comparison" : "Configure comparison"}
        </button>
      </section>
      {compare && <Optimizer scenario benchmark />}
    </>
  );
}
