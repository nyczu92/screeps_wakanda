import { bodyCost, buildBody } from "../../src/spawning/body";
import { planSpawns, TARGETS } from "../../src/spawning/planner";
import { SpawnQueue } from "../../src/spawning/spawnQueue";
import { mockGame } from "../helpers";

const none = { harvester: 0, upgrader: 0, builder: 0 };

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

describe("planSpawns", () => {
  it("queues the missing creeps, most important first", () => {
    const q = new SpawnQueue();
    planSpawns(q, none);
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
    planSpawns(q, none);
    planSpawns(q, none);
    expect(q.countByRole("harvester")).toBe(TARGETS.harvester);
  });

  it("requests only the deficit", () => {
    const q = new SpawnQueue();
    planSpawns(q, { harvester: 2, upgrader: 1, builder: 0 });
    expect(q.dequeue()?.role).toBe("builder");
    expect(q.dequeue()).toBeUndefined();
  });
});

describe("runSpawning", () => {
  // Kolejka to stan modułu, więc każdy test ładuje moduł od nowa.
  function load() {
    jest.resetModules();
    return require("spawning").runSpawning as () => void;
  }

  function setSpawn(energyAvailable: number) {
    const spawnCreep = jest.fn(() => 0);
    mockGame().spawns = {
      Spawn1: { spawning: null, room: { energyAvailable, energyCapacityAvailable: 300 }, spawnCreep }
    };
    return spawnCreep;
  }

  it("spawns a harvester first, with a body that fits the energy", () => {
    const spawnCreep = setSpawn(300);
    load()();
    expect(spawnCreep).toHaveBeenCalledWith(["work", "carry", "move"], "harvester-100", {
      memory: { role: "harvester" }
    });
  });

  it("waits when the energy is not enough for the top request", () => {
    const spawnCreep = setSpawn(150);
    load()();
    expect(spawnCreep).not.toHaveBeenCalled();
  });
});
