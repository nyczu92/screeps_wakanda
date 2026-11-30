import { cachedPerTick } from "../../src/cache/tickCache";
import { pickLeastLoaded } from "../../src/cache/sources";
import { measure, report, resetProfile } from "../../src/cpu/profiler";
import { mockGame } from "../helpers";

describe("measure / report", () => {
  beforeEach(resetProfile);

  function clock(...values: number[]) {
    const getUsed = mockGame().cpu.getUsed as jest.Mock;
    values.forEach(v => getUsed.mockReturnValueOnce(v));
  }

  it("returns the function result and records CPU used", () => {
    clock(1, 3); // start=1, koniec=3 => 2 CPU
    expect(measure("work", () => 42)).toBe(42);
    expect(report()).toContain("work");
    expect(report()).toContain("calls=    1");
    expect(report()).toContain("total=2.00");
  });

  it("still records the cost and rethrows when the function throws", () => {
    clock(0, 1);
    expect(() =>
      measure("boom", () => {
        throw new Error("x");
      })
    ).toThrow("x");
    expect(report()).toContain("boom");
  });

  it("lists the most expensive label first", () => {
    clock(0, 1, 1, 6); // cheap=1, expensive=5
    measure("cheap", () => 0);
    measure("expensive", () => 0);
    const lines = report().split("\n");
    expect(lines[1]).toContain("expensive");
    expect(lines[2]).toContain("cheap");
  });
});

describe("cachedPerTick", () => {
  it("computes once per tick and recomputes on a new tick", () => {
    const compute = jest.fn(() => ({}));
    mockGame().time = 500;
    const a = cachedPerTick("k", compute);
    const b = cachedPerTick("k", compute);
    expect(a).toBe(b);
    expect(compute).toHaveBeenCalledTimes(1);

    mockGame().time = 501;
    cachedPerTick("k", compute);
    expect(compute).toHaveBeenCalledTimes(2);
  });
});

describe("pickLeastLoaded", () => {
  it("picks the source with the fewest assigned creeps", () => {
    expect(pickLeastLoaded(["a", "b", "c"], { a: 2, b: 1, c: 3 })).toBe("b");
  });

  it("treats missing counts as zero and prefers the first on ties", () => {
    expect(pickLeastLoaded(["a", "b"], {})).toBe("a");
    expect(pickLeastLoaded(["a", "b"], { a: 1 })).toBe("b");
  });

  it("returns undefined when the room has no sources", () => {
    expect(pickLeastLoaded([], {})).toBeUndefined();
  });
});
