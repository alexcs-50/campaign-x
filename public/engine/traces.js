export const modes = [
    "Max heap",
    "Min heap",
    "Priority queue",
    "Array sorting",
    "Binary search",
    "DP table",
    "Greedy allocation",
];
export function trace(mode, values, target) {
    const frames = [];
    const snap = (a, active, note) => frames.push({ values: [...a], active, note });
    if (mode === "DP table") {
        let prev = Array(9).fill(0);
        snap(prev, [], "Capacities 0–8. Each package can be selected once.");
        for (const value of values) {
            const cost = 1 + (value % 4), next = prev.slice();
            for (let w = cost; w <= 8; w++) {
                next[w] = Math.max(prev[w], prev[w - cost] + value);
                snap(next, [w], "Package value " +
                    value +
                    ", cost " +
                    cost +
                    " · compare skip with take at capacity " +
                    w);
            }
            prev = next;
        }
    }
    else if (mode === "Greedy allocation") {
        let remaining = 12;
        const assigned = values.map(() => 0);
        snap(assigned, [], "12 units available. Each campaign accepts at most 4 units.");
        for (const { i, v } of values
            .map((v, i) => ({ i, v }))
            .sort((a, b) => b.v - a.v || a.i - b.i)) {
            if (!remaining)
                break;
            assigned[i] = Math.min(4, remaining);
            remaining -= assigned[i];
            snap(assigned, [i], "Fund campaign " +
                (i + 1) +
                " at benefit " +
                v +
                " per unit. " +
                remaining +
                " units remain.");
        }
    }
    else if (mode === "Binary search") {
        const a = values.slice().sort((a, b) => a - b);
        let lo = 0, hi = a.length - 1;
        snap(a, [], "Sorted input · search for " + target);
        while (lo <= hi) {
            const mid = (lo + hi) >>> 1;
            snap(a, [mid], "Compare " +
                a[mid] +
                " with " +
                target +
                " in indices " +
                lo +
                "–" +
                hi);
            if (a[mid] === target) {
                snap(a, [mid], "Found at index " + mid);
                return frames;
            }
            if (a[mid] < target)
                lo = mid + 1;
            else
                hi = mid - 1;
        }
        snap(a, [], "Target absent");
    }
    else if (mode === "Array sorting") {
        const a = values.slice();
        snap(a, [], "Insertion sort starts with a one-element sorted prefix.");
        for (let i = 1; i < a.length; i++) {
            let j = i;
            while (j > 0) {
                snap(a, [j - 1, j], "Compare adjacent values");
                if (a[j - 1] <= a[j])
                    break;
                [a[j - 1], a[j]] = [a[j], a[j - 1]];
                snap(a, [j - 1, j], "Swap values");
                j--;
            }
        }
    }
    else {
        const a = [], wins = (x, y) => (mode === "Min heap" ? x < y : x > y);
        snap(a, [], "Start with an empty heap.");
        for (const v of values) {
            let j = a.push(v) - 1;
            snap(a, [j], "Enqueue " + v);
            while (j > 0) {
                const p = (j - 1) >>> 1;
                snap(a, [p, j], "Compare child with parent");
                if (!wins(a[j], a[p]))
                    break;
                [a[j], a[p]] = [a[p], a[j]];
                snap(a, [p, j], "Swap to restore heap order");
                j = p;
            }
        }
        if (mode === "Priority queue" && a.length) {
            const first = a[0];
            a[0] = a[a.length - 1];
            a.pop();
            snap(a, [0], "Dequeue highest priority " + first);
            let i = 0;
            while (i * 2 + 1 < a.length) {
                let j = i * 2 + 1;
                if (j + 1 < a.length && wins(a[j + 1], a[j]))
                    j++;
                if (!wins(a[j], a[i]))
                    break;
                [a[i], a[j]] = [a[j], a[i]];
                snap(a, [i, j], "Sift down");
                i = j;
            }
        }
    }
    return frames;
}
