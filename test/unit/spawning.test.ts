import { bodyCost, buildBody, buildDefenderBody } from "../../src/spawning/body";
import { emptyCounts, planSpawns, TARGETS } from "../../src/spawning/planner";
import { SpawnQueue } from "../../src/spawning/spawnQueue";
import { mockGame } from "../helpers";

describe("buildBody", () => {
  it("returns an empty body when the budget is below one set", () => {
    expect(buildBody(199)).toEqual([]);
  });

  it("builds one set for 300 energy", () => {
    expect(buildBody(300)).toEqual(["work", "carry", "move"]);
  });

  it("scales with the budget but caps the number of sets", () => {
    expect(buildBody(800)).toHaveLength(12);
    expect(buildBody(100000)).toHaveLength(15);
  });

  it.each([200, 350, 550, 800, 1300])("never exceeds a budget of %i", budget => {
    expect(bodyCost(buildBody(budget))).toBeLessThanOrEqual(budget);
  });
});

describe("buildDefenderBody", () => {
  it("builds attack+move pairs that fit the budget", () => {
    expect(buildDefenderBody(129)).toEqual([]);
    expect(buildDefenderBody(300)).toEqual(["attack", "attack", "move", "move"]);
    expect(bodyCost(buildDefenderBody(300))).toBeLessThanOrEqual(300);
  });
});

describe("planSpawns", () => {
  it("queues the missing creeps, most important first", () => {
    const q = new SpawnQueue();
    planSpawns(q, emptyCounts());
    expect([q.dequeue(), q.dequeue(), q.dequeue(), q.dequeue()].map(r => r?.role)).toEqual([
      "harvester",
      "harvester",
      "upgrader",
      "builder"
    ]);
    expect(q.dequeue()).toBeUndefined();
  });

  it("does not duplicate requests that are already queued", () => {
    const q = new SpawnQueue();
    planSpawns(q, emptyCounts());
    planSpawns(q, emptyCounts());
    expect(q.countByRole("harvester")).toBe(TARGETS.harvester);
  });

  it("requests only the deficit", () => {
    const q = new SpawnQueue();
    planSpawns(q, { ...emptyCounts(), harvester: 2, upgrader: 1 });
    expect(q.dequeue()?.role).toBe("builder");
    expect(q.dequeue()).toBeUndefined();
  });

  it("adds defenders on demand, after harvesters but before upgraders", () => {
    const q = new SpawnQueue();
    planSpawns(q, emptyCounts(), { defender: 2 });
    expect([...Array(7)].map(() => q.dequeue()?.role)).toEqual([
      "harvester",
      "harvester",
      "defender",
      "defender",
      "upgrader",
      "builder",
      undefined
    ]);
  });

  it("counts living defenders against the demand", () => {
    const q = new SpawnQueue();
    planSpawns(q, { ...emptyCounts(), harvester: 2, upgrader: 1, builder: 1, defender: 1 }, { defender: 2 });
    expect(q.dequeue()?.role).toBe("defender");
    expect(q.dequeue()).toBeUndefined();
  });
});

describe("runSpawning", () => {
  // Kolejki to stan modułu, więc każdy test ładuje moduły od nowa.
  function load() {
    jest.resetModules();
    return {
      runSpawning: require("spawning").runSpawning as () => void,
      bus: require("eventing/eventBus").bus,
      registerDefense: require("eventing/defense").registerDefense as (bus: any) => void
    };
  }

  function makeSpawn(roomName: string, energyAvailable: number) {
    const spawnCreep = jest.fn(() => 0);
    const spawn = {
      spawning: null,
      room: { name: roomName, energyAvailable, energyCapacityAvailable: 300 },
      spawnCreep
    };
    return { spawn, spawnCreep };
  }

  it("spawns a harvester first, with a body that fits and a home room", () => {
    const { spawn, spawnCreep } = makeSpawn("W1N1", 300);
    mockGame().spawns = { Spawn1: spawn };
    load().runSpawning();
    expect(spawnCreep).toHaveBeenCalledWith(["work", "carry", "move"], "harvester-W1N1-100", {
      memory: { role: "harvester", home: "W1N1" }
    });
  });

  it("waits when the energy is not enough for the top request", () => {
    const { spawn, spawnCreep } = makeSpawn("W1N1", 150);
    mockGame().spawns = { Spawn1: spawn };
    load().runSpawning();
    expect(spawnCreep).not.toHaveBeenCalled();
  });

  it("runs an independent queue for each room", () => {
    const a = makeSpawn("W1N1", 300);
    const b = makeSpawn("W2N2", 300);
    mockGame().spawns = { A: a.spawn, B: b.spawn };
    load().runSpawning();
    expect(a.spawnCreep).toHaveBeenCalledTimes(1);
    expect(b.spawnCreep).toHaveBeenCalledTimes(1);
    expect((b.spawnCreep.mock.calls[0] as any[])[2]).toEqual({ memory: { role: "harvester", home: "W2N2" } });
  });

  it("counts creeps by home room, not by the room they stand in", () => {
    const { spawn, spawnCreep } = makeSpawn("W1N1", 300);
    mockGame().spawns = { Spawn1: spawn };
    mockGame().creeps = {
      h1: { memory: { role: "harvester", home: "W1N1" }, room: { name: "W5N5" } },
      h2: { memory: { role: "harvester", home: "W1N1" }, room: { name: "W1N1" } },
      u1: { memory: { role: "upgrader", home: "W1N1" }, room: { name: "W1N1" } },
      b1: { memory: { role: "builder", home: "W1N1" }, room: { name: "W1N1" } }
    };
    load().runSpawning();
    expect(spawnCreep).not.toHaveBeenCalled(); // komplet, nikogo nie brakuje
  });

  it("spawns a defender when the room is under attack and the economy is complete", () => {
    const { spawn, spawnCreep } = makeSpawn("W1N1", 300);
    mockGame().spawns = { Spawn1: spawn };
    mockGame().creeps = {
      h1: { memory: { role: "harvester", home: "W1N1" } },
      h2: { memory: { role: "harvester", home: "W1N1" } },
      u1: { memory: { role: "upgrader", home: "W1N1" } },
      b1: { memory: { role: "builder", home: "W1N1" } }
    };
    const { runSpawning, bus, registerDefense } = load();
    registerDefense(bus);
    bus.emit("hostileSpotted", { room: "W1N1", count: 1 });

    runSpawning();

    expect(spawnCreep).toHaveBeenCalledWith(["attack", "attack", "move", "move"], "defender-W1N1-100", {
      memory: { role: "defender", home: "W1N1" }
    });
  });
});
