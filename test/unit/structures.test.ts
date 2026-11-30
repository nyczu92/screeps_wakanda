import { idx, parseGrid } from "../../src/planning/grid";
import { planContainerSpot } from "../../src/planning/layout";
import { planStructures, StructurePoint } from "../../src/planning/structures";

function openRoom(size: number) {
  const rows = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => (x === 0 || y === 0 || x === size - 1 || y === size - 1 ? "#" : ".")).join("")
  );
  return parseGrid(rows);
}

const grid = openRoom(30);
const spawn = { x: 15, y: 15 };
const controller = { x: 26, y: 26 };
const sources = [
  { x: 5, y: 5 },
  { x: 25, y: 5 }
];
const base = (level: number, structures: StructurePoint[] = []) => ({
  grid,
  spawn,
  controller,
  level,
  sources,
  structures: [{ ...spawn, type: "spawn" }, ...structures]
});

describe("planContainerSpot", () => {
  it("picks the free tile next to the source that is closest to the spawn", () => {
    expect(planContainerSpot(grid, { x: 5, y: 5 }, spawn)).toEqual({ x: 6, y: 6 });
  });

  it("skips blocked and wall tiles", () => {
    const blocked = new Set([idx(grid, 6, 6)]);
    const spot = planContainerSpot(grid, { x: 5, y: 5 }, spawn, blocked);
    expect(spot).not.toEqual({ x: 6, y: 6 });
    expect(Math.max(Math.abs(spot!.x - 5), Math.abs(spot!.y - 5))).toBe(1);
  });

  it("returns undefined when every neighbour is taken", () => {
    const blocked = new Set<number>();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) blocked.add(idx(grid, 5 + dx, 5 + dy));
    expect(planContainerSpot(grid, { x: 5, y: 5 }, spawn, blocked)).toBeUndefined();
  });
});

describe("planStructures", () => {
  it("plans nothing at controller level 1", () => {
    expect(planStructures(base(1))).toEqual([]);
  });

  it("puts a container at each source first, then extensions", () => {
    const out = planStructures(base(2));
    expect(out.slice(0, 2).map(p => p.type)).toEqual(["container", "container"]);
    expect(out.filter(p => p.type === "extension")).toHaveLength(5);
    for (const [i, source] of sources.entries()) {
      const c = out[i];
      expect(Math.max(Math.abs(c.x - source.x), Math.abs(c.y - source.y))).toBe(1);
    }
  });

  it("does not add a container for a source that already has one", () => {
    const out = planStructures(base(2, [{ x: 6, y: 5, type: "container" }]));
    expect(out.filter(p => p.type === "container")).toHaveLength(1);
    expect(out.find(p => p.type === "container")!.x).toBeGreaterThan(20); // tylko przy drugim źródle
  });

  it("counts a construction site of a container as already planned", () => {
    const out = planStructures(base(2, [{ x: 6, y: 6, type: "container" }, { x: 26, y: 6, type: "container" }]));
    expect(out.filter(p => p.type === "container")).toHaveLength(0);
  });

  it("only plans the extensions still missing", () => {
    const have = Array.from({ length: 4 }, (_, i) => ({ x: 10 + i * 2, y: 10, type: "extension" }));
    const out = planStructures(base(2, [...have, { x: 6, y: 6, type: "container" }, { x: 26, y: 6, type: "container" }]));
    expect(out.filter(p => p.type === "extension")).toHaveLength(1);
  });

  it("keeps extensions away from sources, controller and containers", () => {
    const out = planStructures(base(3));
    const extensions = out.filter(p => p.type === "extension");
    const near = (p: { x: number; y: number }, o: { x: number; y: number }) =>
      Math.max(Math.abs(p.x - o.x), Math.abs(p.y - o.y)) <= 1;
    for (const e of extensions) {
      expect([...sources, controller].some(o => near(e, o))).toBe(false);
    }
    const all = out.map(p => `${p.x},${p.y}`);
    expect(new Set(all).size).toBe(all.length); // żadne pole dwa razy
  });
});
