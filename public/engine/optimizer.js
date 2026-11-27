import { Heap } from "./structures.js";
export const defaults = {
    budget: 20000,
    min: 500,
    max: 5000,
    unit: 500,
    target: 100,
    efficiency: 1,
    objective: "Conversions",
    algorithm: "Greedy",
    channels: [],
    active: true,
};
export function optimize(rows, cfg) {
    const start = performance.now(), { budget, min, max, unit, target, efficiency, objective } = cfg;
    if (![budget, min, max, unit].every(Number.isSafeInteger) ||
        budget < 0 ||
        min < 0 ||
        max < min ||
        unit < 1 ||
        !Number.isFinite(efficiency) ||
        efficiency <= 0 ||
        !Number.isFinite(target) ||
        target <= 0)
        throw Error("Use whole rupee limits, a positive unit and target, and a maximum at least as large as the minimum.");
    const targetMode = objective === "Target conversions", fixed = cfg.packages === "Fixed campaign packages";
    const eligible = rows.filter((c) => (!cfg.channels.length || cfg.channels.includes(c.channel ?? "")) &&
        (!cfg.active || c.status?.toLowerCase() === "active"));
    if (!eligible.length)
        throw Error("No eligible campaigns. Adjust the status or channel filter.");
    const options = eligible
        .map((c) => {
        if (!c.spend || c.budget === undefined)
            throw Error(c.id +
                " needs positive historical spend and a campaign budget cap. Edit it in Campaigns.");
        const cv = c.conversions === undefined
            ? null
            : (c.conversions / c.spend) * efficiency, rv = c.revenue === undefined ? null : c.revenue / c.spend;
        const benefit = objective === "Revenue"
            ? rv
            : objective === "Profit"
                ? rv === null
                    ? null
                    : rv - 1
                : cv;
        if (benefit === null)
            throw Error(c.id +
                " needs historical " +
                (objective === "Profit" || objective === "Revenue"
                    ? "revenue"
                    : "conversions") +
                ". Edit it in Campaigns.");
        return {
            id: c.id,
            name: c.name ?? c.id,
            original: c.spend,
            originalBudget: c.budget,
            cap: fixed
                ? c.budget >= min &&
                    c.budget <= Math.min(max, budget) &&
                    c.budget % unit === 0
                    ? c.budget / unit
                    : 0
                : Math.floor(Math.min(max, c.budget, budget) / unit),
            benefit,
            cv,
            rv,
        };
    })
        .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const W = Math.floor(budget / unit), low = Math.max(1, Math.ceil(min / unit)), allocation = new Float64Array(options.length);
    if (budget > 0 && !options.some((o) => o.cap >= low))
        throw Error("No eligible package fits the budget, unit and campaign limits.");
    if (cfg.algorithm === "Greedy") {
        const heap = new Heap((a, b) => options[b].benefit - options[a].benefit || a - b);
        options.forEach((o, i) => {
            if (o.cap >= low && o.benefit > 0)
                heap.push(i);
        });
        let remaining = W, achieved = 0;
        while (heap.values.length &&
            remaining >= low &&
            (!targetMode || achieved < target)) {
            const i = heap.pop(), o = options[i];
            if (fixed && remaining < o.cap)
                continue;
            let units = Math.min(remaining, o.cap);
            if (targetMode && !fixed)
                units = Math.min(units, Math.max(low, Math.ceil((target - achieved) / (o.benefit * unit))));
            allocation[i] = units;
            remaining -= units;
            achieved += units * o.benefit * unit;
        }
        if (targetMode && achieved + 1e-9 < target)
            throw Error("Greedy could not reach the target. Try DP or change the constraints.");
    }
    else {
        const cells = (W + 1) * (options.length + 1);
        const work = options.reduce((s, o) => s + (W + 1) * (fixed ? 1 : Math.max(1, o.cap - low + 1)), 0);
        if (cells > 1500000 || work > 16000000)
            throw Error("DP state limit reached. Increase the budget unit or narrow the eligible campaigns.");
        let prev = new Float64Array(W + 1).fill(-Infinity);
        prev[0] = 0;
        const picks = [];
        for (const o of options) {
            const next = prev.slice(), choice = new Int32Array(W + 1);
            const first = fixed ? Math.max(low, o.cap) : low;
            for (let w = first; w <= W; w++)
                for (let n = first; n <= Math.min(w, o.cap); n++) {
                    const score = prev[w - n] + n * unit * o.benefit;
                    if (score > next[w] + 1e-10) {
                        next[w] = score;
                        choice[w] = n;
                    }
                }
            picks.push(choice);
            prev = next;
        }
        let best = 0;
        if (targetMode) {
            best = prev.findIndex((s) => s + 1e-9 >= target);
            if (best < 0)
                throw Error("The requested target exceeds the attainable conversions.");
        }
        else
            for (let w = 1; w <= W; w++)
                if (prev[w] > prev[best] + 1e-10)
                    best = w;
        for (let i = options.length - 1; i >= 0; i--) {
            allocation[i] = picks[i][best];
            best -= allocation[i];
        }
    }
    const lines = options.map((o, i) => ({
        id: o.id,
        name: o.name,
        original: o.original,
        originalBudget: o.originalBudget,
        amount: allocation[i] * unit,
        conversions: o.cv === null ? null : allocation[i] * unit * o.cv,
        revenue: o.rv === null ? null : allocation[i] * unit * o.rv,
    }));
    const total = lines.reduce((s, l) => s + l.amount, 0);
    const sum = (key) => lines.some((l) => l.amount && l[key] === null)
        ? null
        : lines.reduce((s, l) => s + (l[key] ?? 0), 0);
    const revenue = sum("revenue"), conversions = sum("conversions"), profit = revenue === null ? null : revenue - total;
    const previous = options.reduce((s, o) => s + o.original * o.benefit, 0), originalSpend = options.reduce((s, o) => s + o.original, 0);
    const baseline = originalSpend ? (previous * total) / originalSpend : 0;
    const score = objective === "Revenue"
        ? revenue
        : objective === "Profit"
            ? profit
            : conversions;
    return {
        lines,
        total,
        remaining: budget - total,
        conversions,
        revenue,
        profit,
        roi: profit !== null && total ? profit / total : null,
        baseline,
        improvement: baseline > 0 && score !== null ? score / baseline - 1 : null,
        score,
        ms: performance.now() - start,
        algorithm: cfg.algorithm,
        objective,
    };
}
