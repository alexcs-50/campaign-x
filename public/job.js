import { rank } from "./engine/rank.js";
import { optimize } from "./engine/optimizer.js";
import { demo } from "./engine/model.js";
import { importCsv } from "./engine/csv.js";
self.onmessage = async ({ data: q }) => {
  try {
    let value;
    if (q.action === "import")
      value = await importCsv(q.file, q.map, q.skip, (n) =>
        self.postMessage({ progress: n }),
      );
    if (q.action === "rank")
      value = rank(q.rows, q.key, q.algorithm, q.k, q.weight);
    if (q.action === "optimize") value = optimize(q.rows, q.cfg);
    if (q.action === "benchmark") {
      const rows = demo(q.size);
      value = ["Merge sort", "Quick sort", "Heap sort", "Heap top-K"].map(
        (algorithm) => ({ algorithm, ...rank(rows, "roi", algorithm, 10) }),
      );
    }
    self.postMessage({ value });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
