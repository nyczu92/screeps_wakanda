import { idx, parseGrid } from "../../src/planning/grid";
import { planSpawnSite } from "../../src/planning/layout";

const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

const room = (w: number, h: number, extraRows?: (y: number) => string | undefined) =>
  parseGrid(
    Array.from({ length: h }, (_, y) => {
      const custom = extraRows?.(y);
      if (custom) return custom;
      return y === 0 || y === h - 1 ? "#".repeat(w) : "#" + ".".repeat(w - 2) + "#";
    })
  );

describe("planSpawnSite", () => {
  const grid = room(30, 20);

  it("sits as close as possible to all anchors, in open space", () => {
    const anchors = [
      { x: 5, y: 10 },
      { x: 25, y: 10 }
    ];
    const spot = planSpawnSite(grid, anchors)!;
    // pomiędzy kotwicami, a nie przy jednej z nich
    expect(spot.x).toBeGreaterThan(8);
    expect(spot.x).toBeLessThan(22);
  });

  it("never picks a blocked tile and never a tile hugging a wall", () => {
    const anchor = { x: 15, y: 10 };
    const blocked = new Set<number>();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) blocked.add(idx(grid, 15 + dx, 10 + dy));
    const spot = planSpawnSite(grid, [anchor], blocked)!;
    expect(blocked.has(idx(grid, spot.x, spot.y))).toBe(false);
    expect(cheb(spot, anchor)).toBe(2);
    expect(spot.x).toBeGreaterThanOrEqual(3);
    expect(spot.y).toBeGreaterThanOrEqual(3);
  });

  it("falls back to a cramped spot when the room has no spacious one", () => {
    const corridor = parseGrid(["#######", "#.....#", "#######"]);
    const small = parseGrid(["#####", "#...#", "#...#", "#...#", "#####"]);
    expect(planSpawnSite(corridor, [{ x: 3, y: 1 }])).toBeUndefined(); // dt wszędzie = 1: nic nie pasuje
    expect(planSpawnSite(small, [{ x: 2, y: 2 }])).toEqual({ x: 2, y: 2 }); // jedyne pole z dt = 2
  });

  it("ignores places the anchors cannot reach", () => {
    const split = room(21, 11, y => (y > 0 && y < 10 ? "#" + ".".repeat(9) + "#" + ".".repeat(9) + "#" : undefined));
    const spot = planSpawnSite(split, [{ x: 3, y: 5 }])!;
    expect(spot.x).toBeLessThan(10);
  });

  it("is deterministic", () => {
    const anchors = [{ x: 8, y: 6 }, { x: 20, y: 14 }];
    expect(planSpawnSite(grid, anchors)).toEqual(planSpawnSite(grid, anchors));
  });
});
