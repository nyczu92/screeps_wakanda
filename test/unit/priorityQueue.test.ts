import { assert } from "chai";
import { PriorityQueue } from "../../src/ds/PriorityQueue";

const numbers = () => new PriorityQueue<number>((a, b) => a - b);

describe("PriorityQueue", () => {
  it("returns undefined when empty", () => {
    const q = numbers();
    assert.isUndefined(q.pop());
    assert.isUndefined(q.peek());
    assert.equal(q.size, 0);
  });

  it("pops items in priority order", () => {
    const q = numbers();
    [5, 1, 4, 2, 3, 9, 0].forEach(n => q.push(n));
    const out: number[] = [];
    while (q.size > 0) out.push(q.pop() as number);
    assert.deepEqual(out, [0, 1, 2, 3, 4, 5, 9]);
  });

  it("is stable: equal priorities come out in insertion order", () => {
    const q = new PriorityQueue<{ p: number; name: string }>((a, b) => a.p - b.p);
    ["a", "b", "c", "d", "e"].forEach(name => q.push({ p: 1, name }));
    const out: string[] = [];
    while (q.size > 0) out.push((q.pop() as { name: string }).name);
    assert.deepEqual(out, ["a", "b", "c", "d", "e"]);
  });

  it("handles interleaved push and pop", () => {
    const q = numbers();
    q.push(3);
    q.push(1);
    assert.equal(q.pop(), 1);
    q.push(0);
    q.push(2);
    assert.equal(q.pop(), 0);
    assert.equal(q.pop(), 2);
    assert.equal(q.pop(), 3);
  });

  it("matches Array.sort on random input", () => {
    const input = Array.from({ length: 200 }, (_, i) => (i * 7919) % 101);
    const q = numbers();
    input.forEach(n => q.push(n));
    const out: number[] = [];
    while (q.size > 0) out.push(q.pop() as number);
    assert.deepEqual(out, [...input].sort((a, b) => a - b));
  });
});
