import { distanceTransform, floodFill, reserveAround } from "../../src/planning/algorithms";
import { idx, parseGrid } from "../../src/planning/grid";
import { planExtensions } from "../../src/planning/layout";

const at = (grid: ReturnType<typeof parseGrid>, arr: Int16Array, x: number, y: number) => arr[idx(grid, x, y)];

describe("floodFill (BFS)", () => {
  it("measures steps with diagonal moves counting as one", () => {
    const g = parseGrid([".....", ".....", ".....", ".....", "....."]);
    const d = floodFill(g, [{ x: 0, y: 0 }]);
    expect(at(g, d, 0, 0)).toBe(0);
    expect(at(g, d, 1, 1)).toBe(1);
    expect(at(g, d, 4, 4)).toBe(4);
    expect(at(g, d, 4, 0)).toBe(4);
  });

  it("goes around walls", () => {
    const g = parseGrid([
      ".....",
      "####.",
      "....."
    ]);
    const d = floodFill(g, [{ x: 0, y: 0 }]);
    // (0,0)->(3,0): 3 kroki, przekątna do luki (4,1): 4, przekątna do (3,2): 5, w lewo do (0,2): 8
    expect(at(g, d, 0, 2)).toBe(8);
  });

  it("marks unreachable cells with -1", () => {
    const g = parseGrid([
      "..#..",
      "..#..",
      "..#.."
    ]);
    const d = floodFill(g, [{ x: 0, y: 0 }]);
    expect(at(g, d, 4, 1)).toBe(-1);
    expect(at(g, d, 2, 1)).toBe(-1); // sama ściana
  });

  it("starts from several sources at once", () => {
    const g = parseGrid(["........."]);
    const d = floodFill(g, [{ x: 0, y: 0 }, { x: 8, y: 0 }]);
    expect(at(g, d, 4, 0)).toBe(4);
    expect(at(g, d, 7, 0)).toBe(1);
  });

  it("does not enter blocked cells", () => {
    const g = parseGrid(["..."]);
    const d = floodFill(g, [{ x: 0, y: 0 }], new Set([idx(g, 1, 0)]));
    expect(at(g, d, 2, 0)).toBe(-1);
  });

  it("ignores a start that is a wall or out of bounds", () => {
    const g = parseGrid(["#.."]);
    const d = floodFill(g, [{ x: 0, y: 0 }, { x: 9, y: 9 }]);
    expect(Array.from(d)).toEqual([-1, -1, -1]);
  });
});

describe("distanceTransform", () => {
  const room = parseGrid([
    "#######",
    "#.....#",
    "#.....#",
    "#.....#",
    "#.....#",
    "#.....#",
    "#######"
  ]);

  it("is 0 on walls and grows towards the middle of open space", () => {
    const d = distanceTransform(room);
    expect(at(room, d, 0, 0)).toBe(0);
    expect(at(room, d, 1, 1)).toBe(1);
    expect(at(room, d, 2, 2)).toBe(2);
    expect(at(room, d, 3, 3)).toBe(3);
  });

  it("treats the map border as a wall", () => {
    const open = parseGrid(["...", "...", "..."]);
    const d = distanceTransform(open);
    expect(at(open, d, 0, 0)).toBe(1);
    expect(at(open, d, 1, 1)).toBe(2);
  });

  it("is limited by the nearest wall, not the average", () => {
    const g = parseGrid([
      "#######",
      "#.....#",
      "#.....#",
      "#..#..#",
      "#.....#",
      "#.....#",
      "#######"
    ]);
    const d = distanceTransform(g);
    expect(at(g, d, 2, 2)).toBe(1); // sąsiaduje po przekątnej z wewnętrzną ścianą
    expect(at(g, d, 1, 5)).toBe(1);
  });
});

describe("reserveAround", () => {
  it("covers the square around each point and clips at the borders", () => {
    const g = parseGrid(["....", "....", "...."]);
    const r = reserveAround(g, [{ x: 0, y: 0 }], 1);
    expect(r.size).toBe(4); // 2x2 w rogu
    expect(reserveAround(g, [{ x: 1, y: 1 }], 1).size).toBe(9);
    expect(reserveAround(g, [{ x: 1, y: 1 }], 0).size).toBe(1);
  });
});

describe("planExtensions", () => {
  function open(size: number) {
    const rows = Array.from({ length: size }, (_, y) =>
      Array.from({ length: size }, (_, x) => (x === 0 || y === 0 || x === size - 1 || y === size - 1 ? "#" : ".")).join("")
    );
    return parseGrid(rows);
  }

  const grid = open(15);
  const spawn = { x: 7, y: 7 };

  it("returns the requested number of distinct positions", () => {
    const out = planExtensions(grid, spawn, 10);
    expect(out).toHaveLength(10);
    expect(new Set(out.map(p => `${p.x},${p.y}`)).size).toBe(10);
  });

  it("uses a checkerboard so creeps can walk between buildings", () => {
    for (const p of planExtensions(grid, spawn, 20)) {
      expect((p.x + p.y) % 2).toBe((spawn.x + spawn.y) % 2);
    }
  });

  it("keeps away from walls and from the spawn ring", () => {
    const dt = distanceTransform(grid);
    for (const p of planExtensions(grid, spawn, 30)) {
      expect(dt[idx(grid, p.x, p.y)]).toBeGreaterThanOrEqual(2);
      expect(Math.max(Math.abs(p.x - spawn.x), Math.abs(p.y - spawn.y))).toBeGreaterThanOrEqual(2);
    }
  });

  it("picks the closest positions first", () => {
    const dist = floodFill(grid, [spawn]);
    const out = planExtensions(grid, spawn, 15).map(p => dist[idx(grid, p.x, p.y)]);
    expect(out).toEqual([...out].sort((a, b) => a - b));
  });

  it("skips blocked cells", () => {
    const first = planExtensions(grid, spawn, 1)[0];
    const next = planExtensions(grid, spawn, 1, new Set([idx(grid, first.x, first.y)]))[0];
    expect(next).not.toEqual(first);
  });

  it("is deterministic", () => {
    expect(planExtensions(grid, spawn, 12)).toEqual(planExtensions(grid, spawn, 12));
  });

  it("returns fewer positions when there is not enough room", () => {
    expect(planExtensions(open(5), { x: 2, y: 2 }, 50).length).toBeLessThan(5);
  });

  it("never plans cells that cannot be reached from the spawn", () => {
    const split = parseGrid([
      "###############",
      "#......#......#",
      "#......#......#",
      "#......#......#",
      "#......#......#",
      "#......#......#",
      "#......#......#",
      "#......#......#",
      "###############"
    ]);
    for (const p of planExtensions(split, { x: 3, y: 3 }, 100)) {
      expect(p.x).toBeLessThan(7);
    }
  });
});
