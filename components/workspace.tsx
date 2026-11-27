"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Layers3,
  ChartNoAxesCombined,
  ListOrdered,
  SlidersHorizontal,
  GitCompareArrows,
  FlaskConical,
  Network,
  History,
  Database,
  FileBarChart,
  Settings,
  BookOpen,
  PanelLeft,
  Sun,
  Moon,
  Command,
  X,
} from "lucide-react";
import { demo } from "../lib/model";
import { read, write, type Store } from "./data";
export const pages = [
  ["", "Overview", LayoutDashboard],
  ["campaigns", "Campaigns", Layers3],
  ["analytics", "Campaign analytics", ChartNoAxesCombined],
  ["ranking", "Campaign ranking", ListOrdered],
  ["optimizer", "Budget optimizer", SlidersHorizontal],
  ["simulator", "Scenario simulator", GitCompareArrows],
  ["algorithm-lab", "Algorithm comparison", FlaskConical],
  ["visualizer", "Structure visualizer", Network],
  ["history", "Execution history", History],
  ["datasets", "Dataset manager", Database],
  ["reports", "Reports", FileBarChart],
  ["settings", "Settings", Settings],
  ["documentation", "Documentation", BookOpen],
] as const;
const initial = (): Store => ({
  rows: demo(),
  source: "Synthetic demo",
  runs: [],
  benchmark: [],
  scenarios: [],
});
type Context = {
  data: Store;
  save: (d: Store) => Promise<void>;
  replace: (rows: Store["rows"], source: string) => Promise<void>;
  notify: (s: string) => void;
  dark: boolean;
  toggle: () => void;
};
const C = createContext<Context | null>(null);
export function useWorkspace() {
  const c = useContext(C);
  if (!c) throw Error("Workspace unavailable");
  return c;
}
export function Workspace({ children }: { children: React.ReactNode }) {
  const path = usePathname().split("/")[1] || "",
    current = pages.find((p) => p[0] === path);
  const [data, set] = useState<Store | null>(null),
    [dark, theme] = useState(false),
    [collapsed, collapse] = useState(false),
    [menu, show] = useState(false),
    [msg, notify] = useState(""),
    [error, fail] = useState(""),
    [attempt, retry] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let live = true;
    read()
      .then((d) => {
        if (live) {
          set(d ?? initial());
          theme(localStorage.getItem("cx-theme") === "dark");
        }
      })
      .catch((e) => {
        if (live) fail(String(e));
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  const toast = (s: string) => {
    notify(s);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => notify(""), 5000);
  };
  const save = async (d: Store) => {
    try {
      const expected = data?.revision ?? 0,
        next = { ...d, revision: expected + 1 };
      await write(next, expected);
      set(next);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Unable to save workspace");
      throw e;
    }
  };
  const toggle = () => {
    localStorage.setItem("cx-theme", dark ? "light" : "dark");
    theme(!dark);
  };
  return (
    <div
      className={
        "shell " +
        (dark ? "dark " : "") +
        (collapsed ? "collapsed " : "") +
        (menu ? "mobile-open" : "")
      }
    >
      {menu && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => show(false)}
        />
      )}
      <aside>
        <Link className="brand" href="/">
          <span className="brandmark">ϟ</span>
          <b>
            Campaign <em>x</em>
          </b>
        </Link>
        <nav>
          {pages.map(([slug, title, Icon], i) => (
            <div key={slug}>
              {[0, 6, 9].includes(i) && (
                <small>
                  {i === 0
                    ? "Workspace"
                    : i === 6
                      ? "Optimization lab"
                      : "Management"}
                </small>
              )}
              <Link
                href={"/" + slug}
                onClick={() => show(false)}
                title={title}
                aria-current={path === slug ? "page" : undefined}
              >
                <Icon size={17} />
                <span>{title}</span>
              </Link>
            </div>
          ))}
        </nav>
        <div className="profile">
          <b>HS</b>
          <span>
            Himanshu Suman<small>Personal workspace</small>
          </span>
        </div>
      </aside>
      <div className="main">
        <header>
          <button
            aria-label="Toggle navigation"
            onClick={() =>
              innerWidth <= 800 ? show(!menu) : collapse(!collapsed)
            }
          >
            <PanelLeft size={18} />
          </button>
          <span className="crumb">
            Workspace <i>/</i> <strong>{current?.[1] ?? "Overview"}</strong>
          </span>
          <div className="grow" />
          
          <button onClick={toggle} aria-label="Toggle theme">
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </header>
        <main>
          {error ? (
            <section className="panel">
              <h2>Workspace storage unavailable</h2>
              <p>{error}</p>
              <button
                onClick={() => {
                  fail("");
                  retry(attempt + 1);
                }}
              >
                Retry
              </button>
            </section>
          ) : data ? (
            <C.Provider
              value={{
                data,
                save,
                replace: (rows, source) =>
                  save({
                    rows,
                    source,
                    runs: [],
                    benchmark: [],
                    scenarios: [],
                  }),
                notify: toast,
                dark,
                toggle,
              }}
            >
              {children}
            </C.Provider>
          ) : (
            <div className="skeleton">Loading campaign data…</div>
          )}
        </main>
      </div>
      {msg && (
        <div className="toast" role="status">
          <Command size={16} />
          {msg}
          <button aria-label="Dismiss" onClick={() => notify("")}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
