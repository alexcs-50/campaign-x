/** Separate chaining with a load factor below 0.75 on initial construction. */
export class HashIndex<T> {
  buckets: Array<Array<[string, T]> | undefined>;
  constructor(expectedSize: number) {
    this.buckets = new Array(
      Math.max(8, 2 ** Math.ceil(Math.log2(expectedSize / 0.75 || 1))),
    );
  }
  bucket(key: string) {
    let hash = 2166136261;
    for (let i = 0; i < key.length; i++)
      hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
    return hash & (this.buckets.length - 1);
  }
  set(key: string, value: T) {
    const i = this.bucket(key),
      chain = (this.buckets[i] ??= []);
    const pair = chain.find((p) => p[0] === key);
    if (pair) pair[1] = value;
    else chain.push([key, value]);
  }
  get(key: string) {
    return this.buckets[this.bucket(key)]?.find((p) => p[0] === key)?.[1];
  }
  has(key: string) {
    return this.get(key) !== undefined;
  }
}
