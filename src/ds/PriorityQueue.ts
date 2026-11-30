interface Entry<T> {
  item: T;
  seq: number;
}

/**
 * Kolejka priorytetowa na kopcu binarnym (min-heap), napisana ręcznie.
 *  - push/pop: O(log n), peek: O(1)
 *  - compare(a, b) < 0 oznacza "a wychodzi wcześniej".
 *  - remis rozstrzyga kolejność wstawienia (stabilność = FIFO przy równym priorytecie),
 *    bo sam kopiec nie jest stabilny.
 */
export class PriorityQueue<T> {
  private heap: Entry<T>[] = [];
  private seq = 0;

  constructor(private readonly compare: (a: T, b: T) => number) {}

  get size(): number {
    return this.heap.length;
  }

  peek(): T | undefined {
    return this.heap[0]?.item;
  }

  push(item: T): void {
    this.heap.push({ item, seq: this.seq++ });
    this.siftUp(this.heap.length - 1);
  }

  pop(): T | undefined {
    const top = this.heap[0];
    if (!top) return undefined;
    const last = this.heap.pop() as Entry<T>;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.siftDown(0);
    }
    return top.item;
  }

  /** Elementy w dowolnej kolejności (do zliczania/podglądu, nie do iteracji po priorytecie). */
  items(): T[] {
    return this.heap.map(e => e.item);
  }

  private before(i: number, j: number): boolean {
    const c = this.compare(this.heap[i].item, this.heap[j].item);
    return c < 0 || (c === 0 && this.heap[i].seq < this.heap[j].seq);
  }

  private swap(i: number, j: number): void {
    [this.heap[i], this.heap[j]] = [this.heap[j], this.heap[i]];
  }

  private siftUp(i: number): void {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.before(i, parent)) return;
      this.swap(i, parent);
      i = parent;
    }
  }

  private siftDown(i: number): void {
    const n = this.heap.length;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let best = i;
      if (l < n && this.before(l, best)) best = l;
      if (r < n && this.before(r, best)) best = r;
      if (best === i) return;
      this.swap(i, best);
      i = best;
    }
  }
}
