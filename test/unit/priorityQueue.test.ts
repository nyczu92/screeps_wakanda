import { PriorityQueue } from "../../src/ds/PriorityQueue";

const numbers = () => new PriorityQueue<number>((a, b) => a - b);

function drain<T>(q: PriorityQueue<T>): T[] {
  const out: T[] = [];
  while (q.size > 0) out.push(q.pop() as T);
  return out;
}

describe("PriorityQueue", () => {
  it("returns undefined when empty", () => {
    const q = numbers();
    expect(q.pop()).toBeUndefined();
    expect(q.peek()).toBeUndefined();
    expect(q.size).toBe(0);
  });

  it("pops items in priority order", () => {
    const q = numbers();
    [5, 1, 4, 2, 3, 9, 0].forEach(n => q.push(n));
    expect(drain(q)).toEqual([0, 1, 2, 3, 4, 5, 9]);
  });

  it("is stable: equal priorities come out in insertion order", () => {
    const q = new PriorityQueue<{ p: number; name: string }>((a, b) => a.p - b.p);
    ["a", "b", "c", "d", "e"].forEach(name => q.push({ p: 1, name }));
    expect(drain(q).map(x => x.name)).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("handles interleaved push and pop", () => {
    const q = numbers();
    q.push(3);
    q.push(1);
    expect(q.pop()).toBe(1);
    q.push(0);
    q.push(2);
    expect(drain(q)).toEqual([0, 2, 3]);
  });

  it("matches Array.sort on pseudo-random input", () => {
    const input = Array.from({ length: 200 }, (_, i) => (i * 7919) % 101);
    const q = numbers();
    input.forEach(n => q.push(n));
    expect(drain(q)).toEqual([...input].sort((a, b) => a - b));
  });
});
