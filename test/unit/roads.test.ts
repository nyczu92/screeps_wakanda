import { dijkstra, pathTo, pathToAdjacent, planRoadTiles, SWAMP_COST, UNREACHED } from "../../src/planning/algorithms";
import { idx, parseGrid } from "../../src/planning/grid";
import { planStructures } from "../../src/planning/structures";

const chebyshev = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

describe("dijkstra", () => {
  it("equals BFS on a grid without swamps", () => {
    const g = parseGrid(["......", "......", "......"]);
    const { dist } = dijkstra(g, { x: 0, y: 0 });
    expect(dist[idx(g, 5, 0)]).toBe(5);
    expect(dist[idx(g, 5, 2)]).toBe(5);
    expect(dist[idx(g, 2, 2)]).toBe(2);
  });

  it("prices swamp tiles higher", () => {
    const g = parseGrid([".~~~."]);
    const { dist } = dijkstra(g, { x: 0, y: 0 });
    expect(dist[idx(g, 4, 0)]).toBe(3 * SWAMP_COST + 1);
  });

  it("walks around swamp when a plain detour is cheaper", () => {
    const g = parseGrid([
      ".....",
      ".~~~.",
      "....."
    ]);
    const map = dijkstra(g, { x: 0, y: 1 });
    const path = pathTo(g, map, { x: 4, y: 1 });
    expect(map.dist[idx(g, 4, 1)]).toBe(4);
    expect(path.some(p => g.swamps![idx(g, p.x, p.y)] === 1)).toBe(false);
  });

  it("crosses swamp only when there is no alternative", () => {
    const g = parseGrid([
      "#~#",
      "#~#",
      "#.#"
    ]);
    const map = dijkstra(g, { x: 1, y: 2 });
    expect(map.dist[idx(g, 1, 0)]).toBe(2 * SWAMP_COST);
  });

  it("marks cells behind walls as unreachable", () => {
    const g = parseGrid(["..#.."]);
    const { dist } = dijkstra(g, { x: 0, y: 0 });
    expect(dist[idx(g, 4, 0)]).toBe(UNREACHED);
  });

  it("respects blocked cells and invalid starts", () => {
    const g = parseGrid(["..."]);
    const blocked = new Set([idx(g, 1, 0)]);
    expect(dijkstra(g, { x: 0, y: 0 }, blocked).dist[idx(g, 2, 0)]).toBe(UNREACHED);
    expect(dijkstra(g, { x: 9, y: 9 }).dist.every(d => d === UNREACHED)).toBe(true);
  });
});

describe("pathTo / pathToAdjacent", () => {
  const g = parseGrid(Array.from({ length: 7 }, () => "..........."));

  it("returns a connected path from start to goal", () => {
    const map = dijkstra(g, { x: 1, y: 3 });
    const path = pathTo(g, map, { x: 9, y: 3 });
    expect(path[0]).toEqual({ x: 1, y: 3 });
    expect(path[path.length - 1]).toEqual({ x: 9, y: 3 });
    expect(path).toHaveLength(9);
    for (let i = 1; i < path.length; i++) expect(chebyshev(path[i - 1], path[i])).toBe(1);
  });

  it("returns an empty path for an unreachable goal", () => {
    const walled = parseGrid(["..#.."]);
    expect(pathTo(walled, dijkstra(walled, { x: 0, y: 0 }), { x: 4, y: 0 })).toEqual([]);
  });

  it("stops next to the target instead of on it", () => {
    const map = dijkstra(g, { x: 1, y: 3 });
    const path = pathToAdjacent(g, map, { x: 9, y: 3 });
    const end = path[path.length - 1];
    expect(chebyshev(end, { x: 9, y: 3 })).toBe(1);
    expect(path.some(p => p.x === 9 && p.y === 3)).toBe(false);
  });
});

describe("planRoadTiles", () => {
  const g = parseGrid(Array.from({ length: 11 }, (_, y) => (y === 0 || y === 10 ? "#".repeat(21) : "#" + ".".repeat(19) + "#")));
  const spawn = { x: 3, y: 5 };
  const source = { x: 17, y: 3 };
  const controller = { x: 17, y: 8 };

  it("lays a connected road from the spawn to each target without covering the targets", () => {
    const tiles = planRoadTiles(g, spawn, [source, controller]);
    const points = [...tiles].map(i => ({ x: i % g.width, y: Math.floor(i / g.width) }));
    expect(points.some(p => p.x === source.x && p.y === source.y)).toBe(false);
    expect(points.some(p => p.x === spawn.x && p.y === spawn.y)).toBe(false);
    expect(points.some(p => chebyshev(p, source) === 1)).toBe(true);
    expect(points.some(p => chebyshev(p, controller) === 1)).toBe(true);
    // droga do dwóch celów dzieli początek trasy: mniej pól niż dwie osobne trasy
    expect(tiles.size).toBeLessThan(2 * 14);
  });

  it("skips swamp tiles (roads on swamp cost five times more)", () => {
    const swampy = parseGrid(["...~~~..."]);
    const tiles = planRoadTiles(swampy, { x: 0, y: 0 }, [{ x: 8, y: 0 }]);
    for (const i of tiles) expect(swampy.swamps![i]).toBe(0);
  });

  it("is deterministic", () => {
    expect([...planRoadTiles(g, spawn, [source, controller])]).toEqual([...planRoadTiles(g, spawn, [source, controller])]);
  });
});

describe("planStructures with roads", () => {
  const g = parseGrid(Array.from({ length: 21 }, (_, y) => (y === 0 || y === 20 ? "#".repeat(41) : "#" + ".".repeat(39) + "#")));
  const spawn = { x: 10, y: 10 };
  const sources = [{ x: 30, y: 5 }];
  const controller = { x: 30, y: 15 };
  const roadTiles = planRoadTiles(g, spawn, [...sources, controller]);
  const ctx = (level: number, structures: { x: number; y: number; type: string }[] = []) => ({
    grid: g,
    spawn,
    controller,
    level,
    sources,
    roadTiles,
    structures: [{ ...spawn, type: "spawn" }, ...structures]
  });

  it("plans no roads before the minimum controller level", () => {
    expect(planStructures(ctx(2)).some(p => p.type === "road")).toBe(false);
  });

  it("plans roads last and never on an occupied tile", () => {
    const first = [...roadTiles][0];
    const occupiedRoad = { x: first % g.width, y: Math.floor(first / g.width), type: "road" };
    const out = planStructures(ctx(3, [occupiedRoad]));
    const types = out.map(p => p.type);
    expect(types.lastIndexOf("extension")).toBeLessThan(types.indexOf("road"));
    expect(out.some(p => p.type === "road" && p.x === occupiedRoad.x && p.y === occupiedRoad.y)).toBe(false);
  });

  it("keeps extensions off the road tiles", () => {
    const out = planStructures(ctx(4));
    for (const p of out.filter(o => o.type === "extension")) {
      expect(roadTiles.has(idx(g, p.x, p.y))).toBe(false);
    }
  });
});
