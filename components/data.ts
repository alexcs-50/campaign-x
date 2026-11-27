import Papa from "papaparse";
import type { Campaign } from "../lib/model";
import type { optimize, Config } from "../lib/optimizer";
import type { rank } from "../lib/rank";
export type Result = ReturnType<typeof optimize>;
export type Run = { when: string; cfg: Config; result: Result };
export type Bench = { algorithm: string } & ReturnType<typeof rank>;
export type Store = {
  revision?: number;
  rows: Campaign[];
  source: string;
  runs: Run[];
  benchmark: Bench[];
  scenarios: Run[];
};
export const money = (x: number | null | undefined) =>
  x == null
    ? "—"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      }).format(x);
export const number = (x: number | null | undefined) =>
  x == null
    ? "—"
    : new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(x);
export const percent = (x: number | null | undefined) =>
  x == null ? "—" : number(x * 100) + "%";
export function csv(name: string, data: object[]) {
  const columns = new Set<string>();
  for (const row of data) for (const key of Object.keys(row)) columns.add(key);
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob(
        [
          "\uFEFF",
          Papa.unparse(data, { columns: [...columns], escapeFormulae: true }),
        ],
        { type: "text/csv;charset=utf-8" },
      ),
    );
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function job<T>(q: object, progress?: (n: number) => void) {
  return new Promise<T>((resolve, reject) => {
    const w = new Worker("/job.js", { type: "module" });
    w.onmessage = (e) => {
      if ("progress" in e.data) {
        progress?.(e.data.progress);
        return;
      }
      w.terminate();
      if (e.data.error) reject(Error(e.data.error));
      else resolve(e.data.value);
    };
    w.onerror = (e) => {
      w.terminate();
      reject(Error(e.message || "Processing failed"));
    };
    w.postMessage(q);
  });
}
let opening: Promise<IDBDatabase> | undefined;
function db() {
  return (opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("campaign-x-workspace", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("data");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      opening = undefined;
      reject(req.error);
    };
  }));
}
export async function read() {
  const database = await db();
  return new Promise<Store | undefined>((resolve, reject) => {
    const req = database
      .transaction("data")
      .objectStore("data")
      .get("workspace");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function write(value: Store, expected: number) {
  const database = await db();
  return new Promise<void>((resolve, reject) => {
    const tx = database.transaction("data", "readwrite"),
      store = tx.objectStore("data"),
      request = store.get("revision");
    let conflict = false;
    request.onsuccess = () => {
      if ((request.result ?? 0) !== expected) {
        conflict = true;
        tx.abort();
        return;
      }
      store.put(value, "workspace");
      store.put(expected + 1, "revision");
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () =>
      reject(
        conflict
          ? Error("Workspace changed during this operation. Refresh and retry.")
          : tx.error,
      );
    tx.onerror = () => reject(tx.error);
  });
}
