import { parseGrid } from "../../src/planning/grid";
import { planStructures } from "../../src/planning/structures";
import { board, planTasks } from "../../src/tasks";
import { pickRepairTarget, runTowers } from "../../src/towers";
import { fakeRoom, mockGame } from "../helpers";

const hurt = (hits: number, hitsMax = 100) => ({ hits, hitsMax });

describe("pickRepairTarget", () => {
  it("returns the most damaged structure below the threshold", () => {
    const worst = hurt(20);
    expect(pickRepairTarget([hurt(70), worst, hurt(50)])).toBe(worst);
  });

  it("returns undefined when everything is healthy enough", () => {
    expect(pickRepairTarget([hurt(100), hurt(90), hurt(81)])).toBeUndefined();
    expect(pickRepairTarget([])).toBeUndefined();
  });

  it("compares ratios, not absolute hit points", () => {
    const small = hurt(50, 100); // 50%
    const big = hurt(900, 1000); // 90%
    expect(pickRepairTarget([big, small])).toBe(small);
  });
});

describe("runTowers", () => {
  const tower = (energy: number, enemy?: unknown) => ({
    structureType: "tower",
    store: { getUsedCapacity: () => energy },
    pos: { findClosestByRange: jest.fn(() => enemy) },
    attack: jest.fn(),
    repair: jest.fn()
  });

  function setup(name: string, towers: any[], opts: { hostiles?: unknown[]; damaged?: unknown[] } = {}) {
    const room = fakeRoom(name, {
      [FIND_MY_STRUCTURES]: towers,
      [FIND_HOSTILE_CREEPS]: opts.hostiles ?? [],
      [FIND_STRUCTURES]: opts.damaged ?? []
    });
    mockGame().rooms = { [name]: room };
    return room;
  }

  it("shoots the closest hostile with every tower", () => {
    const enemy = { id: "e1" };
    const t1 = tower(900, enemy);
    const t2 = tower(900, enemy);
    setup("T-attack", [t1, t2], { hostiles: [enemy] });

    runTowers();

    expect(t1.attack).toHaveBeenCalledWith(enemy);
    expect(t2.attack).toHaveBeenCalledWith(enemy);
    expect(t1.repair).not.toHaveBeenCalled();
  });

  it("repairs the most damaged road when the room is quiet", () => {
    const road = { hits: 10, hitsMax: 100 };
    const t = tower(900);
    setup("T-repair", [t], { damaged: [{ hits: 70, hitsMax: 100 }, road] });
    mockGame().time = 100; // wielokrotność interwału

    runTowers();

    expect(t.repair).toHaveBeenCalledWith(road);
  });

  it("keeps an energy reserve for shooting instead of repairing", () => {
    const t = tower(100);
    setup("T-reserve", [t], { damaged: [{ hits: 10, hitsMax: 100 }] });
    runTowers();
    expect(t.repair).not.toHaveBeenCalled();
  });

  it("does not look for damage on off-interval ticks", () => {
    const t = tower(900);
    const room = setup("T-interval", [t], { damaged: [{ hits: 10, hitsMax: 100 }] });
    mockGame().time = 101;
    runTowers();
    expect(t.repair).not.toHaveBeenCalled();
    expect(room.find).not.toHaveBeenCalledWith(FIND_STRUCTURES, expect.anything());
  });

  it("ignores rooms without towers", () => {
    const room = setup("T-none", []);
    runTowers();
    expect(room.find).toHaveBeenCalledTimes(1); // tylko szukanie wież
  });
});

describe("tower planning and refilling", () => {
  const grid = parseGrid(Array.from({ length: 21 }, (_, y) => (y === 0 || y === 20 ? "#".repeat(31) : "#" + ".".repeat(29) + "#")));
  const ctx = (level: number, structures: { x: number; y: number; type: string }[] = []) => ({
    grid,
    spawn: { x: 15, y: 10 },
    controller: { x: 28, y: 18 },
    level,
    sources: [{ x: 3, y: 3 }],
    structures: [{ x: 15, y: 10, type: "spawn" }, ...structures]
  });

  it("plans no tower before controller level 3", () => {
    expect(planStructures(ctx(2)).some(p => p.type === "tower")).toBe(false);
  });

  it("plans one tower at level 3, before the extensions, and not twice", () => {
    const out = planStructures(ctx(3));
    expect(out.filter(p => p.type === "tower")).toHaveLength(1);
    const types = out.map(p => p.type);
    expect(types.indexOf("tower")).toBeLessThan(types.indexOf("extension"));
    const tower = out.find(p => p.type === "tower")!;
    expect(planStructures(ctx(3, [{ x: tower.x, y: tower.y, type: "tower" }])).some(p => p.type === "tower")).toBe(false);
  });

  it("builds the container site before extension and road sites", () => {
    const room = fakeRoom("T-build", {
      [FIND_MY_STRUCTURES]: [],
      [FIND_MY_CONSTRUCTION_SITES]: [
        { id: "road1", structureType: "road" },
        { id: "ext1", structureType: "extension" },
        { id: "con1", structureType: "container" }
      ]
    });
    mockGame().rooms = { "T-build": room };
    mockGame().time = 100;

    planTasks();

    expect(board.claim("b1", ["build"], "T-build")?.id).toBe("build:con1");
    expect(board.claim("b2", ["build"], "T-build")?.id).toBe("build:ext1");
    expect(board.claim("b3", ["build"], "T-build")?.id).toBe("build:road1");
    ["b1", "b2", "b3"].forEach(n => board.complete(n));
  });

  it("queues refill tasks for towers with the same priority as the spawn", () => {
    const room = fakeRoom("T-tasks", {
      [FIND_MY_STRUCTURES]: [
        { id: "ext1", structureType: "extension" },
        { id: "tow1", structureType: "tower" }
      ],
      [FIND_MY_CONSTRUCTION_SITES]: []
    });
    mockGame().rooms = { "T-tasks": room };
    mockGame().time = 100;

    planTasks();

    expect(board.claim("t1", ["refill"], "T-tasks")?.id).toBe("refill:tow1");
    expect(board.claim("t2", ["refill"], "T-tasks")?.id).toBe("refill:ext1");
    board.complete("t1");
    board.complete("t2");
  });
});
