export function createRng(seed: number) {
  let state = seed >>> 0;
  return {
    next() {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 0x100000000;
    },
    int(max: number) {
      return Math.floor(this.next() * max);
    },
    pick<T>(items: T[]): T {
      return items[this.int(items.length)];
    },
  };
}

export type Rng = ReturnType<typeof createRng>;
