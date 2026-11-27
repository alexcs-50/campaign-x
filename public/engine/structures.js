/** The comparator determines min/max priority. Root operations are logarithmic. */
export class Heap {
    values = [];
    compare;
    constructor(compare) {
        this.compare = compare;
    }
    push(value) {
        let i = this.values.push(value) - 1;
        while (i > 0) {
            const parent = Math.floor((i - 1) / 2);
            if (this.compare(value, this.values[parent]) >= 0)
                break;
            this.values[i] = this.values[parent];
            i = parent;
        }
        this.values[i] = value;
    }
    pop() {
        const root = this.values[0], last = this.values.pop();
        if (this.values.length && last !== undefined) {
            let i = 0;
            while (i * 2 + 1 < this.values.length) {
                let child = i * 2 + 1;
                if (child + 1 < this.values.length &&
                    this.compare(this.values[child + 1], this.values[child]) < 0)
                    child++;
                if (this.compare(last, this.values[child]) <= 0)
                    break;
                this.values[i] = this.values[child];
                i = child;
            }
            this.values[i] = last;
        }
        return root;
    }
}
export class Queue {
    items = [];
    head = 0;
    push(item) {
        this.items.push(item);
    }
    shift() {
        if (this.head === this.items.length)
            return undefined;
        const result = this.items[this.head++];
        if (this.head === this.items.length) {
            this.items = [];
            this.head = 0;
        }
        return result;
    }
}
export function linearSearch(rows, match) {
    return rows.filter(match);
}
export function binarySearch(ids, id) {
    let lo = 0, hi = ids.length - 1;
    while (lo <= hi) {
        const m = (lo + hi) >>> 1;
        if (ids[m] === id)
            return m;
        if (ids[m] < id)
            lo = m + 1;
        else
            hi = m - 1;
    }
    return -1;
}
export function mergeSort(a, cmp) {
    if (a.length < 2)
        return a.slice();
    const mid = a.length >>> 1, left = mergeSort(a.slice(0, mid), cmp), right = mergeSort(a.slice(mid), cmp), out = [];
    let i = 0, j = 0;
    while (i < left.length && j < right.length)
        out.push(cmp(left[i], right[j]) <= 0 ? left[i++] : right[j++]);
    return out.concat(left.slice(i), right.slice(j));
}
export function quickSort(input, cmp) {
    const a = input.slice(), stack = [[0, a.length - 1]];
    while (stack.length) {
        const [lo, hi] = stack.pop();
        if (lo >= hi)
            continue;
        const pivot = a[(lo + hi) >>> 1];
        let i = lo, j = hi;
        while (i <= j) {
            while (cmp(a[i], pivot) < 0)
                i++;
            while (cmp(a[j], pivot) > 0)
                j--;
            if (i <= j) {
                [a[i], a[j]] = [a[j], a[i]];
                i++;
                j--;
            }
        }
        if (lo < j)
            stack.push([lo, j]);
        if (i < hi)
            stack.push([i, hi]);
    }
    return a;
}
export function heapSort(a, cmp, k = a.length) {
    if (k <= 0)
        return [];
    const h = new Heap((x, y) => cmp(y, x));
    for (const item of a) {
        h.push(item);
        if (h.values.length > k)
            h.pop();
    }
    const result = [];
    while (h.values.length)
        result.push(h.pop());
    return result.reverse();
}
