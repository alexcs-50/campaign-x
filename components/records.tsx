"use client";
import { useMemo, useRef, useState } from "react";
import {
  Plus,
  Upload,
  Download,
  Search,
  Database,
  FileSpreadsheet,
} from "lucide-react";
import { useWorkspace } from "./workspace";
import { Notice, Select, Table, Title } from "./common";
import { csv, job, money, number } from "./data";
import { demo, fields, numeric, validate, type Campaign } from "../lib/model";
import { binarySearch, linearSearch, mergeSort } from "../lib/structures";
import { mapping, importCsv } from "../lib/csv";
import Link from "next/link";
import { HashIndex } from "../lib/indexes";
type Preview = Awaited<ReturnType<typeof importCsv>>;
export function Campaigns() {
  const { data, replace, notify } = useWorkspace(),
    [search, query] = useState(""),
    [channel, filter] = useState("All"),
    [sort, order] = useState("Campaign ID"),
    [page, go] = useState(0),
    [edit, editing] = useState<Record<string, string> | null>(null),
    [detail, view] = useState(""),
    [original, identify] = useState(""),
    [msg, message] = useState(""),
    [busy, working] = useState(false);
  const { index, ids } = useMemo(() => {
    const index = new HashIndex<Campaign>(data.rows.length);
    for (const c of data.rows) index.set(c.id, c);
    return {
      index,
      ids: mergeSort(
        data.rows.map((c) => c.id),
        (a, b) => (a < b ? -1 : a > b ? 1 : 0),
      ),
    };
  }, [data.rows]);
  const filtered = useMemo(() => {
    let r: Campaign[];
    const s = search.trim();
    if (s && binarySearch(ids, s) >= 0) r = [index.get(s)!];
    else
      r = linearSearch(
        data.rows,
        (c) =>
          !s ||
          [c.id, c.name, c.company].some((v) =>
            v?.toLowerCase().includes(s.toLowerCase()),
          ),
      );
    if (channel !== "All") r = r.filter((c) => c.channel === channel);
    return mergeSort(r, (a, b) =>
      sort === "Spend"
        ? (b.spend ?? -1) - (a.spend ?? -1)
        : sort === "Conversions"
          ? (b.conversions ?? -1) - (a.conversions ?? -1)
          : a.id.localeCompare(b.id),
    );
  }, [search, channel, sort, data.rows, index, ids]);
  const slice = Math.min(
      page,
      Math.max(0, Math.ceil(filtered.length / 15) - 1),
    ),
    selected = index.get(detail);
  const begin = (c?: Campaign) => {
    view("");
    identify(c?.id ?? "");
    editing(
      Object.fromEntries(
        Object.entries(c ?? {}).map(([k, v]) => [k, String(v)]),
      ),
    );
    message("");
  };
  const store = async (next: Campaign[]) => {
    await replace(
      next,
      data.source === "Synthetic demo" ? "Edited demo" : data.source,
    );
    go(0);
  };
  return (
    <>
      <Title
        eyebrow="Workspace"
        title="Campaigns"
        desc="Manage campaign records and inspect their measured inputs."
      >
        <Link href="/datasets" className="btn">
          <Upload size={16} />
          Import CSV
        </Link>
        <button className="primary" onClick={() => begin()}>
          <Plus size={16} />
          Add campaign
        </button>
      </Title>
      {edit && (
        <section className="panel">
          <h2>{original ? "Edit campaign" : "Add campaign"}</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              working(true);
              try {
                const c = validate(edit);
                if (index.has(c.id) && c.id !== original)
                  throw Error("Campaign ID already exists");
                await store(
                  original
                    ? data.rows.map((r) => (r.id === original ? c : r))
                    : [...data.rows, c],
                );
                editing(null);
                notify("Campaign saved");
              } catch (e) {
                message(String(e));
              } finally {
                working(false);
              }
            }}
          >
            <div className="formgrid">
              {fields.map((k) => (
                <label key={k}>
                  {k}
                  {k === "id" ? " *" : ""}
                  {["roi", "rate"].includes(k) ? " (fraction)" : ""}
                  <input
                    required={k === "id"}
                    type={
                      numeric.includes(k)
                        ? "number"
                        : ["start", "end"].includes(k)
                          ? "date"
                          : "text"
                    }
                    step="any"
                    value={edit[k] ?? ""}
                    onChange={(e) => editing({ ...edit, [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
            <Notice text={msg} />
            <div className="actions">
              <button disabled={busy} className="primary">
                Save campaign
              </button>
              <button type="button" onClick={() => editing(null)}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}
      {selected && (
        <section className="panel">
          <div className="charthead">
            <h2>{selected.name ?? selected.id}</h2>
            <button onClick={() => view("")}>Close details</button>
          </div>
          <div className="facts">
            {fields.map((k) => (
              <div key={k}>
                <small>{k}</small>
                <b>{selected[k] ?? "—"}</b>
              </div>
            ))}
          </div>
          <div className="actions">
            <button onClick={() => begin(selected)}>Edit campaign</button>
            <button
              disabled={busy}
              onClick={async () => {
                if (
                  !confirm(
                    "Delete " +
                      selected.id +
                      " and clear previous analysis results?",
                  )
                )
                  return;
                working(true);
                try {
                  await store(data.rows.filter((c) => c.id !== selected.id));
                  view("");
                  notify("Campaign deleted");
                } catch (e) {
                  notify(String(e));
                } finally {
                  working(false);
                }
              }}
            >
              Delete campaign
            </button>
          </div>
        </section>
      )}
      <section className="panel">
        <div className="toolbar">
          <label>
            Search campaigns
            <div className="search">
              <Search size={16} />
              <input
                placeholder="Name, ID or company"
                value={search}
                onChange={(e) => {
                  query(e.target.value);
                  go(0);
                }}
              />
            </div>
          </label>
          <Select
            label="Channel"
            value={channel}
            options={[
              "All",
              ...new Set(
                data.rows.map((c) => c.channel).filter((v): v is string => !!v),
              ),
            ]}
            onChange={(v) => {
              filter(v);
              go(0);
            }}
          />
          <Select
            label="Sort by"
            value={sort}
            options={["Campaign ID", "Spend", "Conversions"]}
            onChange={order}
          />
          <button
            disabled={!filtered.length}
            onClick={() => csv("campaigns", filtered)}
          >
            <Download size={15} />
            Export
          </button>
        </div>
        <Table
          headers={[
            "Campaign",
            "Channel",
            "Status",
            "Spend",
            "Conversions",
            "Details",
          ]}
          rows={filtered.slice(slice * 15, slice * 15 + 15).map((c) => [
            c.name ?? c.id,
            c.channel ?? "—",
            c.status ?? "—",
            money(c.spend),
            number(c.conversions),
            <button
              key={c.id}
              onClick={() => {
                view(c.id);
                editing(null);
                scrollTo(0, 0);
              }}
            >
              View
            </button>,
          ])}
        />
        <div className="pager">
          {number(filtered.length)} records · Page {slice + 1} of{" "}
          {Math.max(1, Math.ceil(filtered.length / 15))}
          <button disabled={!slice} onClick={() => go(slice - 1)}>
            Previous
          </button>
          <button
            disabled={(slice + 1) * 15 >= filtered.length}
            onClick={() => go(slice + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </>
  );
}
export function Datasets() {
  const { data, replace, notify } = useWorkspace(),
    input = useRef<HTMLInputElement>(null),
    [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState<Preview | null>(null),
    [map, setMap] = useState<string[]>([]),
    [skip, clean] = useState(false),
    [busy, working] = useState(false),
    [pct, progress] = useState(0),
    [msg, message] = useState("");
  const previewFile = async (f?: File) => {
    if (!f || busy) return;
    setFile(f);
    setPreview(null);
    working(true);
    message("");
    progress(0);
    try {
      const p = await job<Preview>(
        { action: "import", file: f, map: null },
        progress,
      );
      setPreview(p);
      setMap(mapping(p.header));
    } catch (e) {
      message(String(e));
    } finally {
      working(false);
    }
  };
  const commit = async () => {
    if (
      !file ||
      busy ||
      !confirm("Replace the current dataset and clear its analysis history?")
    )
      return;
    working(true);
    progress(0);
    try {
      const r = await job<Preview>(
        { action: "import", file, map, skip },
        progress,
      );
      await replace(r.rows!, file.name);
      message(
        number(r.rows!.length) +
          " imported · " +
          r.invalid +
          " skipped (" +
          r.duplicates +
          " duplicates) · " +
          r.missing +
          " rows with missing mapped fields. " +
          (r.issues ?? []).join(" / "),
      );
      setPreview(null);
      setFile(null);
      notify("Dataset imported");
    } catch (e) {
      message(String(e));
    } finally {
      working(false);
    }
  };
  return (
    <>
      <Title
        eyebrow="Data management"
        title="Dataset manager"
        desc="Preview, map and validate campaign data before replacing your workspace."
      >
        <button onClick={() => csv("campaign-x-sample", demo(20))}>
          <Download size={16} />
          Sample CSV
        </button>
      </Title>
      <div className="duo">
        <section className="panel">
          <Database />
          <h2>Active dataset</h2>
          <p>
           {number(data.rows.length)} campaigns
          </p>
          <button
            disabled={busy}
            onClick={async () => {
              if (
                confirm(
                  "Restore the synthetic demo and clear analysis history?",
                )
              ) {
                working(true);
                try {
                  await replace(demo(), "Synthetic demo");
                  message("Demo restored");
                  setPreview(null);
                } catch (e) {
                  message(String(e));
                } finally {
                  working(false);
                }
              }
            }}
          >
            Restore demo
          </button>
        </section>
        <section
          className="drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void previewFile(e.dataTransfer.files[0]);
          }}
        >
          <FileSpreadsheet />
          <h2>Drop a campaign CSV</h2>
          <p>Up to 200,000 records · UTF-8</p>
          <input
            ref={input}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => {
              void previewFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button disabled={busy} onClick={() => input.current?.click()}>
            Choose CSV file
          </button>
        </section>
      </div>
      {busy && (
        <div role="status" className="panel">
          Processing CSV · {pct}% <progress value={pct} max={100} />
        </div>
      )}
      <Notice text={msg} />
      {preview && (
        <section className="panel">
          <h2>Map columns</h2>
          <p>
            Rates and ROI use fractions. Acquisition cost maps to cost per
            acquisition. Blank optional measurements stay unknown.
          </p>
          <div className="formgrid">
            {preview.header.map((h, i) => (
              <label key={i}>
                {h}
                <select
                  value={map[i]}
                  onChange={(e) =>
                    setMap(map.map((v, j) => (j === i ? e.target.value : v)))
                  }
                >
                  <option value="">Ignore column</option>
                  {fields.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <h3>Preview</h3>
          <Table headers={preview.header} rows={preview.sample} />
          <label className="check">
            <input
              type="checkbox"
              checked={skip}
              onChange={(e) => clean(e.target.checked)}
            />
            Skip invalid rows and keep the first valid record per ID
          </label>
          <button disabled={busy} className="primary" onClick={commit}>
            Import dataset
          </button>
        </section>
      )}
    </>
  );
}
