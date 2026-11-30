import { containerNear } from "../../src/economy/containers";
import { economyDemand } from "../../src/economy/demand";
import { bodyCost, buildHaulerBody, buildMinerBody } from "../../src/spawning/body";
import { emptyCounts } from "../../src/spawning/planner";
import { runStateMachine } from "../../src/fsm/stateMachine";
import { fullestContainer, hauler } from "../../src/roles/hauler";
import { miner } from "../../src/roles/miner";
import { board } from "../../src/tasks";
import { fakeCreep, fakeRoom, mockGame } from "../helpers";

const source = (id: string, x: number, y: number) => ({ id, pos: { x, y } });
const container = (x: number, y: number, energy = 0) => ({
  pos: { x, y },
  structureType: "container",
  store: { getUsedCapacity: () => energy }
});

describe("bodies", () => {
  it("miner: as many WORK as affordable (max 5) plus one MOVE", () => {
    expect(buildMinerBody(100)).toEqual([]);
    expect(buildMinerBody(300)).toEqual(["work", "work", "move"]);
    expect(buildMinerBody(10000)).toEqual(["work", "work", "work", "work", "work", "move"]);
    expect(bodyCost(buildMinerBody(550))).toBeLessThanOrEqual(550);
  });

  it("hauler: CARRY/MOVE pairs, capped", () => {
    expect(buildHaulerBody(99)).toEqual([]);
    expect(buildHaulerBody(200)).toEqual(["carry", "carry", "move", "move"]);
    expect(buildHaulerBody(100000)).toHaveLength(12);
  });
});

describe("containerNear", () => {
  it("finds a container within one tile of the source", () => {
    const containers = [container(20, 20), container(11, 10)];
    expect(containerNear({ x: 10, y: 10 }, containers)).toBe(containers[1]);
    expect(containerNear({ x: 5, y: 5 }, containers)).toBeUndefined();
  });
});

describe("economyDemand", () => {
  const sources = [source("s1", 10, 10), source("s2", 30, 30)];
  const room = (name: string, containers: unknown[]) =>
    fakeRoom(name, { [FIND_SOURCES]: sources, [FIND_STRUCTURES]: containers });

  it("asks for nothing without a room or without containers", () => {
    expect(economyDemand(undefined, emptyCounts())).toEqual({});
    expect(economyDemand(room("E-none", []), emptyCounts())).toEqual({});
  });

  it("wants one miner and one hauler per covered source", () => {
    const demand = economyDemand(room("E-one", [container(11, 10)]), emptyCounts());
    expect(demand).toEqual({ miner: 1, hauler: 1 });
  });

  it("drops the harvester target once miners and haulers are in place", () => {
    const alive = { ...emptyCounts(), miner: 2, hauler: 2 };
    const demand = economyDemand(room("E-two", [container(11, 10), container(31, 30)]), alive);
    expect(demand).toEqual({ miner: 2, hauler: 2, harvester: 0 });
  });

  it("wants a second builder when many construction sites are waiting", () => {
    const sites = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `site${i}` }));
    const crowded = fakeRoom("E-sites3", { [FIND_MY_CONSTRUCTION_SITES]: sites(3) });
    const calm = fakeRoom("E-sites2", { [FIND_MY_CONSTRUCTION_SITES]: sites(2) });
    expect(economyDemand(crowded, emptyCounts())).toEqual({ builder: 2 });
    expect(economyDemand(calm, emptyCounts())).toEqual({});
  });

  it("combines the builder demand with miners and haulers", () => {
    const r = fakeRoom("E-both", {
      [FIND_SOURCES]: sources,
      [FIND_STRUCTURES]: [container(11, 10)],
      [FIND_MY_CONSTRUCTION_SITES]: [{}, {}, {}, {}, {}]
    });
    expect(economyDemand(r, emptyCounts())).toEqual({ miner: 1, hauler: 1, builder: 2 });
  });

  it("keeps the harvester fallback while the hauler is missing", () => {
    const alive = { ...emptyCounts(), miner: 1, hauler: 0 };
    expect(economyDemand(room("E-fallback", [container(11, 10)]), alive).harvester).toBeUndefined();
  });
});

describe("miner role", () => {
  const roomWith = (name: string) => fakeRoom(name, { [FIND_SOURCES]: [source("s1", 10, 10)], [FIND_STRUCTURES]: [container(11, 10)] });

  beforeEach(() => {
    mockGame().getObjectById.mockImplementation((id: string) => (id === "s1" ? source("s1", 10, 10) : null));
  });

  it("walks onto the container first", () => {
    const creep = fakeCreep({ name: "m1", room: roomWith("M-walk"), pos: { x: 3, y: 3 } });
    creep.memory.sourceId = "s1";
    runStateMachine(creep, miner);
    expect(creep.memory.state).toBe("move");
    expect(creep.moveTo).toHaveBeenCalledWith(expect.objectContaining({ pos: { x: 11, y: 10 } }), { reusePath: 10 });
  });

  it("mines without moving once it stands on the container", () => {
    const creep = fakeCreep({ name: "m1", room: roomWith("M-mine"), pos: { x: 11, y: 10 } });
    creep.memory.sourceId = "s1";
    runStateMachine(creep, miner);
    expect(creep.memory.state).toBe("mine");
    expect(creep.harvest).toHaveBeenCalled();
    expect(creep.moveTo).not.toHaveBeenCalled();
  });

  it("takes the source that has no miner yet", () => {
    const sources = [source("s1", 10, 10), source("s2", 30, 30)];
    const room = fakeRoom("M-spread", { [FIND_SOURCES]: sources, [FIND_STRUCTURES]: [container(11, 10), container(31, 30)] });
    mockGame().getObjectById.mockImplementation((id: string) => sources.find(s => s.id === id) ?? null);
    mockGame().creeps = { other: { memory: { role: "miner", sourceId: "s1" } } };
    const creep = fakeCreep({ name: "m2", room, pos: { x: 3, y: 3 } });

    runStateMachine(creep, miner);

    expect(creep.memory.sourceId).toBe("s2");
  });
});

describe("hauler role", () => {
  afterEach(() => {
    while (board.claim("cleanup", ["refill", "build"], "W1N1")) board.complete("cleanup");
  });

  it("fullestContainer picks the biggest stock and ignores empty ones", () => {
    const a = container(1, 1, 100);
    const b = container(2, 2, 900);
    expect(fullestContainer([a, b, container(3, 3, 0)])).toBe(b);
    expect(fullestContainer([container(1, 1, 0)])).toBeUndefined();
  });

  it("withdraws from the fullest container and walks there when out of range", () => {
    const full = container(11, 10, 800);
    const room = fakeRoom("H-pickup", { [FIND_STRUCTURES]: [container(1, 1, 50), full] });
    const creep = fakeCreep({ name: "h1", room, used: 0, free: 100, withdraw: jest.fn(() => -9) });

    runStateMachine(creep, hauler);

    expect(creep.withdraw).toHaveBeenCalledWith(full, "energy");
    expect(creep.moveTo).toHaveBeenCalledWith(full, { reusePath: 10 });
  });

  it("sets off with at least half a load instead of waiting to be full", () => {
    const creep = fakeCreep({ name: "h1", state: "pickup", used: 50, free: 50 });
    runStateMachine(creep, hauler);
    expect(creep.memory.state).toBe("deliver");
  });

  it("keeps waiting while the load is under half", () => {
    const creep = fakeCreep({ name: "h1", state: "pickup", used: 20, free: 80, room: fakeRoom("H-wait") });
    runStateMachine(creep, hauler);
    expect(creep.memory.state).toBe("pickup");
  });

  it("delivers to the refill task and goes back for more when empty", () => {
    const spawn = { store: { getFreeCapacity: () => 100 } };
    mockGame().getObjectById.mockReturnValue(spawn);
    board.add({ id: "refill:sp", kind: "refill", room: "W1N1", targetId: "sp", priority: 0 });
    const creep = fakeCreep({ name: "h1", state: "deliver", used: 100, free: 0 });

    runStateMachine(creep, hauler);
    expect(creep.transfer).toHaveBeenCalledWith(spawn, "energy");

    const empty = fakeCreep({ name: "h1", state: "deliver", used: 0, free: 100, room: fakeRoom("W1N1") });
    runStateMachine(empty, hauler);
    expect(empty.memory.state).toBe("pickup");
  });

  it("does nothing useful but does not crash when there are no tasks", () => {
    const creep = fakeCreep({ name: "h1", state: "deliver", used: 100, free: 0 });
    expect(() => runStateMachine(creep, hauler)).not.toThrow();
    expect(creep.upgradeController).not.toHaveBeenCalled();
  });
});
