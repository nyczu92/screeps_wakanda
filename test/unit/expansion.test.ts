import { pickClaimTarget, expansionDemandFor } from "../../src/expansion/claim";
import { nextScoutTarget, roomDepths } from "../../src/expansion/graph";
import { runStateMachine } from "../../src/fsm/stateMachine";
import { claimer } from "../../src/roles/claimer";
import { pioneer } from "../../src/roles/pioneer";
import { scout } from "../../src/roles/scout";
import { buildClaimerBody, buildScoutBody, bodyFor } from "../../src/spawning/body";
import { fakeCreep, fakeRoom, mockGame, mockMemory } from "../helpers";

const world: Record<string, string[]> = { A: ["B", "C"], B: ["A", "D"], C: ["A"], D: ["B", "E"], E: ["D"] };
const neighbors = (room: string) => world[room] ?? [];

/** Atrapa Game.map z prostego grafu pokoi (klucze wyjść jak w grze: liczby). */
function setWorld(graph: Record<string, string[]>) {
  mockGame().map = {
    describeExits: (room: string) => {
      const list = graph[room];
      if (!list) return null;
      return list.reduce((acc, r, i) => ({ ...acc, [i * 2 + 1]: r }), {});
    },
    getRoomStatus: () => ({ status: "normal" })
  };
}

describe("roomDepths (BFS over rooms)", () => {
  it("returns rooms by distance, nearest first, limited by depth", () => {
    const depths = roomDepths("A", neighbors, 2);
    expect([...depths]).toEqual([
      ["A", 0],
      ["B", 1],
      ["C", 1],
      ["D", 2]
    ]);
  });

  it("handles a start without neighbours and cycles", () => {
    expect([...roomDepths("Z", neighbors, 3)]).toEqual([["Z", 0]]);
    const ring = (r: string) => ({ X: ["Y"], Y: ["X"] }[r as "X"] ?? []);
    expect(roomDepths("X", ring, 5).size).toBe(2);
  });
});

describe("nextScoutTarget", () => {
  it("goes to the nearest room without any intel", () => {
    expect(nextScoutTarget("A", neighbors, { B: { t: 100 } }, 200)).toBe("C");
  });

  it("revisits rooms whose intel is too old", () => {
    expect(nextScoutTarget("A", neighbors, { B: { t: 0 }, C: { t: 4900 }, D: { t: 4900 } }, 5000)).toBe("B");
  });

  it("returns undefined when everything within reach is fresh", () => {
    const fresh = { B: { t: 100 }, C: { t: 100 }, D: { t: 100 } };
    expect(nextScoutTarget("A", neighbors, fresh, 200)).toBeUndefined();
  });

  it("visits the nearest unexplored room from where the scout stands, not from home", () => {
    const tree: Record<string, string[]> = { A: ["B", "C"], B: ["A", "D"], C: ["A"], D: ["B"] };
    const n = (r: string) => tree[r] ?? [];
    const intel = { B: { t: 100 } };
    expect(nextScoutTarget("A", n, intel, 200)).toBe("C"); // od domu: C jest bliżej
    expect(nextScoutTarget("A", n, intel, 200, 2, 3000, "B")).toBe("D"); // ze środka B: D to jeden krok
  });

  it("never wanders outside the area around home", () => {
    const line: Record<string, string[]> = { H: ["X"], X: ["H", "Y"], Y: ["X", "Z"], Z: ["Y"] };
    const n = (r: string) => line[r] ?? [];
    expect(nextScoutTarget("H", n, { X: { t: 100 }, Y: { t: 100 } }, 200, 2, 3000, "Y")).toBeUndefined(); // Z poza zasięgiem
  });

  it("does not look further than maxDepth", () => {
    const fresh = { B: { t: 100 }, C: { t: 100 } };
    expect(nextScoutTarget("A", neighbors, fresh, 200, 1)).toBeUndefined(); // D (głębokość 2) poza zasięgiem
  });
});

describe("pickClaimTarget", () => {
  const intel = (over: Partial<RoomIntel> = {}): RoomIntel => ({ t: 1, sources: 2, hasController: true, ...over });

  it("prefers more sources and a shorter trip", () => {
    const target = pickClaimTarget(
      [
        { room: "near-poor", depth: 1, intel: intel({ sources: 1 }) },
        { room: "near-rich", depth: 1, intel: intel({ sources: 2 }) },
        { room: "far-rich", depth: 3, intel: intel({ sources: 2 }) }
      ],
      new Set()
    );
    expect(target).toBe("near-rich");
  });

  it("skips owned, reserved, controller-less, source-less and excluded rooms", () => {
    const target = pickClaimTarget(
      [
        { room: "owned", depth: 1, intel: intel({ owner: "bob" }) },
        { room: "reserved", depth: 1, intel: intel({ reservedBy: "bob" }) },
        { room: "no-controller", depth: 1, intel: intel({ hasController: false }) },
        { room: "no-sources", depth: 1, intel: intel({ sources: 0 }) },
        { room: "avoided", depth: 1, intel: intel() }
      ],
      new Set(["avoided"])
    );
    expect(target).toBeUndefined();
  });

  it("breaks ties by room name so the choice is deterministic", () => {
    const target = pickClaimTarget(
      [
        { room: "W2N2", depth: 1, intel: intel() },
        { room: "W1N1", depth: 1, intel: intel() }
      ],
      new Set()
    );
    expect(target).toBe("W1N1");
  });
});

describe("expansionDemandFor", () => {
  const base = { isMother: true, capacity: 800, targetOwned: false, targetHasSpawn: false };

  it("asks for nothing from a room that is not the mother", () => {
    expect(expansionDemandFor({ ...base, isMother: false })).toEqual({});
  });

  it("asks for a claimer only when the room can afford CLAIM", () => {
    expect(expansionDemandFor(base)).toEqual({ claimer: 1 });
    expect(expansionDemandFor({ ...base, capacity: 550 })).toEqual({});
  });

  it("asks for pioneers once the room is ours but has no spawn, and stops when it has one", () => {
    expect(expansionDemandFor({ ...base, targetOwned: true })).toEqual({ pioneer: 2 });
    expect(expansionDemandFor({ ...base, targetOwned: true, targetHasSpawn: true })).toEqual({});
  });
});

describe("expansion bodies", () => {
  it("scout is a single MOVE, claimer needs 650", () => {
    expect(buildScoutBody(49)).toEqual([]);
    expect(buildScoutBody(300)).toEqual(["move"]);
    expect(buildClaimerBody(649)).toEqual([]);
    expect(buildClaimerBody(650)).toEqual(["claim", "move"]);
    expect(bodyFor("pioneer", 300)).toEqual(["work", "carry", "move"]);
  });
});

describe("recordIntel", () => {
  function load() {
    jest.resetModules();
    return require("expansion/intel").recordIntel as () => void;
  }

  it("stores a snapshot of every visible room and refreshes it only after a while", () => {
    const room = fakeRoom(
      "I-room",
      { [FIND_SOURCES]: [{}, {}] },
      { controller: { owner: { username: "bob" }, reservation: { username: "eve" } } }
    );
    mockGame().rooms = { "I-room": room };
    mockGame().time = 1000;
    const recordIntel = load();

    recordIntel();
    expect(mockMemory().intel["I-room"]).toEqual({ t: 1000, sources: 2, hasController: true, owner: "bob", reservedBy: "eve" });

    mockGame().time = 1100;
    recordIntel();
    expect(mockMemory().intel["I-room"].t).toBe(1000); // za wcześnie na odświeżenie

    mockGame().time = 1200;
    recordIntel();
    expect(mockMemory().intel["I-room"].t).toBe(1200);
  });
});

describe("planExpansion", () => {
  function load() {
    jest.resetModules(); // moduły trzymają cache sąsiadów i zwiadowców
    return {
      planExpansion: require("expansion").planExpansion as () => void,
      expansionDemand: require("expansion").expansionDemand as (room: unknown) => Record<string, number>,
      bus: require("eventing/eventBus").bus
    };
  }

  const home = (over: Record<string, unknown> = {}) =>
    fakeRoom("HOME", {}, { controller: { my: true, level: 3 }, energyCapacityAvailable: 800, ...over });

  beforeEach(() => {
    setWorld({ HOME: ["N1", "N2"], N1: ["HOME"], N2: ["HOME"] });
    mockGame().gcl = { level: 2 };
    mockGame().rooms = { HOME: home() };
    mockGame().spawns = { S: { room: { name: "HOME" } } };
    mockGame().time = 100;
    mockMemory().autoExpand = true;
    mockMemory().intel = {
      N1: { t: 50, sources: 2, hasController: true },
      N2: { t: 50, sources: 1, hasController: true }
    };
  });

  it("never starts an expedition unless the player switched it on", () => {
    mockMemory().autoExpand = false;
    load().planExpansion();
    expect(mockMemory().expansion).toBeUndefined();
  });

  it("picks the best neighbour, records the plan and announces it", () => {
    const { planExpansion, bus } = load();
    const started = jest.fn();
    bus.on("expansionStarted", started);

    planExpansion();

    expect(mockMemory().expansion).toEqual({ from: "HOME", target: "N1", since: 100 });
    expect(started).toHaveBeenCalledWith({ from: "HOME", to: "N1" });
  });

  it("does nothing when GCL does not allow another room", () => {
    mockGame().gcl = { level: 1 };
    load().planExpansion();
    expect(mockMemory().expansion).toBeUndefined();
  });

  it("does nothing when no room is strong enough to be the mother", () => {
    mockGame().rooms = { HOME: home({ controller: { my: true, level: 2 } }) };
    load().planExpansion();
    expect(mockMemory().expansion).toBeUndefined();

    mockGame().rooms = { HOME: home({ energyCapacityAvailable: 550 }) };
    load().planExpansion();
    expect(mockMemory().expansion).toBeUndefined();
  });

  it("skips rooms that failed before", () => {
    mockMemory().avoid = ["N1"];
    load().planExpansion();
    expect(mockMemory().expansion?.target).toBe("N2");
  });

  it("does not plan on off-interval ticks", () => {
    mockGame().time = 101;
    load().planExpansion();
    expect(mockMemory().expansion).toBeUndefined();
  });

  it("finishes the plan once the target is ours and has a spawn", () => {
    mockMemory().expansion = { from: "HOME", target: "N1", since: 0 };
    mockGame().rooms = { HOME: home(), N1: fakeRoom("N1", {}, { controller: { my: true, level: 1 } }) };
    mockGame().spawns = { S: { room: { name: "HOME" } }, S2: { room: { name: "N1" } } };
    const { planExpansion, bus } = load();
    const done = jest.fn();
    bus.on("expansionCompleted", done);

    planExpansion();

    expect(mockMemory().expansion).toBeUndefined();
    expect(done).toHaveBeenCalledWith({ room: "N1" });
  });

  it("gives up after the timeout and remembers the failure", () => {
    mockMemory().expansion = { from: "HOME", target: "N1", since: 0 };
    mockGame().time = 5100;
    load().planExpansion();
    expect(mockMemory().expansion).toBeUndefined();
    expect(mockMemory().avoid).toEqual(["N1"]);
  });

  it("keeps waiting while the plan is still in progress", () => {
    mockMemory().expansion = { from: "HOME", target: "N1", since: 0 };
    load().planExpansion();
    expect(mockMemory().expansion).toEqual({ from: "HOME", target: "N1", since: 0 });
  });

  describe("expansionDemand", () => {
    it("wants one scout while there is something left to explore", () => {
      mockMemory().intel = { N1: { t: 90, sources: 2, hasController: true } }; // N2 nieznany
      mockGame().time = 100;
      expect(load().expansionDemand(home({ controller: { my: true, level: 2 } }))).toEqual({ scout: 1 });
    });

    it("wants no scout once the neighbourhood is known, or in a level 1 room", () => {
      mockMemory().intel = {
        N1: { t: 90, sources: 2, hasController: true },
        N2: { t: 90, sources: 1, hasController: true }
      };
      expect(load().expansionDemand(home())).toEqual({});
      mockMemory().intel = {};
      expect(load().expansionDemand(home({ controller: { my: true, level: 1 } }))).toEqual({});
    });

    it("wants a claimer in the mother room while the target is not ours", () => {
      mockMemory().expansion = { from: "HOME", target: "N1", since: 0 };
      expect(load().expansionDemand(home())).toEqual({ claimer: 1 });
    });

    it("wants pioneers when the target is ours but has no spawn", () => {
      mockMemory().expansion = { from: "HOME", target: "N1", since: 0 };
      mockGame().rooms = { HOME: home(), N1: fakeRoom("N1", {}, { controller: { my: true, level: 1 } }) };
      expect(load().expansionDemand(home())).toEqual({ pioneer: 2 });
    });

    it("asks nothing from other rooms or unknown rooms", () => {
      mockMemory().expansion = { from: "OTHER", target: "N1", since: 0 };
      expect(load().expansionDemand(home())).toEqual({});
      expect(load().expansionDemand(undefined)).toEqual({});
    });
  });
});

describe("travelling roles", () => {
  const enteredRoom = (name: string, extra: Record<string, unknown> = {}) => fakeRoom(name, {}, extra);

  describe("scout", () => {
    beforeEach(() => {
      setWorld({ SC1: ["SC2", "SC3"], SC2: ["SC1"], SC3: ["SC1"] });
      mockMemory().intel = {};
    });

    it("heads for the nearest unexplored neighbour", () => {
      const creep = fakeCreep({ name: "s1", room: enteredRoom("SC1") });
      creep.memory.home = "SC1";

      runStateMachine(creep, scout);

      expect(creep.memory.target).toBe("SC2");
      const [position, options] = creep.moveTo.mock.calls[0];
      expect(position).toMatchObject({ x: 25, y: 25, roomName: "SC2" });
      expect(options).toEqual({ reusePath: 50, range: 22 });
    });

    it("picks the next room after it has seen the target", () => {
      mockMemory().intel = { SC2: { t: 100, sources: 1, hasController: true } };
      const creep = fakeCreep({ name: "s1", room: enteredRoom("SC2") });
      creep.memory.home = "SC1";
      creep.memory.target = "SC2";

      runStateMachine(creep, scout);

      expect(creep.memory.target).toBe("SC3");
    });

    it("writes off an unreachable room instead of retrying forever", () => {
      const creep = fakeCreep({ name: "s1", room: enteredRoom("SC1"), moveTo: jest.fn(() => -2) });
      creep.memory.home = "SC1";

      runStateMachine(creep, scout);

      expect(mockMemory().intel.SC2).toMatchObject({ sources: 0, hasController: false });
      expect(creep.memory.target).toBeUndefined();
    });

    it("idles when everything has been explored", () => {
      mockMemory().intel = {
        SC2: { t: 100, sources: 1, hasController: true },
        SC3: { t: 100, sources: 1, hasController: true }
      };
      const creep = fakeCreep({ name: "s1", room: enteredRoom("SC1") });
      creep.memory.home = "SC1";
      runStateMachine(creep, scout);
      expect(creep.moveTo).not.toHaveBeenCalled();
    });
  });

  describe("claimer", () => {
    it("travels toward the target room", () => {
      const creep = fakeCreep({ name: "c1", room: enteredRoom("HOME") });
      creep.memory.target = "N1";
      runStateMachine(creep, claimer);
      expect(creep.memory.state).toBe("travel");
      expect(creep.moveTo.mock.calls[0][0]).toMatchObject({ roomName: "N1" });
    });

    it("claims the controller once inside the target room, walking up if needed", () => {
      const controller = { id: "ctrl", my: false };
      const creep = fakeCreep({
        name: "c1",
        room: enteredRoom("N1", { controller }),
        claimController: jest.fn(() => -9)
      });
      creep.memory.target = "N1";

      runStateMachine(creep, claimer);

      expect(creep.memory.state).toBe("claim");
      expect(creep.claimController).toHaveBeenCalledWith(controller);
      expect(creep.moveTo).toHaveBeenCalledWith(controller, { reusePath: 10 });
    });

    it("removes itself after the room has been claimed", () => {
      const creep = fakeCreep({
        name: "c1",
        state: "claim",
        room: enteredRoom("N1", { controller: { my: true } }),
        claimController: jest.fn(),
        suicide: jest.fn()
      });
      creep.memory.target = "N1";

      runStateMachine(creep, claimer);

      expect(creep.suicide).toHaveBeenCalled();
      expect(creep.claimController).not.toHaveBeenCalled();
    });
  });

  describe("pioneer", () => {
    it("travels first, then works like a builder in the target room", () => {
      const far = fakeCreep({ name: "p1", room: enteredRoom("HOME") });
      far.memory.target = "N1";
      runStateMachine(far, pioneer);
      expect(far.memory.state).toBe("travel");
      expect(far.moveTo.mock.calls[0][0]).toMatchObject({ roomName: "N1" });

      const source = { id: "pn-src", pos: { x: 3, y: 3 } };
      mockGame().getObjectById.mockReturnValue(source);
      const there = fakeCreep({
        name: "p1",
        used: 0,
        free: 50,
        room: fakeRoom("N1-pioneer", { [FIND_SOURCES]: [source] }, { controller: {} })
      });
      there.memory.target = "N1-pioneer";
      runStateMachine(there, pioneer);

      expect(there.memory.state).toBe("harvest");
      expect(there.harvest).toHaveBeenCalledWith(source);
    });
  });
});

describe("spawning a claimer", () => {
  it("passes the expansion target to the new creep", () => {
    jest.resetModules();
    setWorld({ HOME: [] });
    const spawnCreep = jest.fn(() => 0);
    mockGame().rooms = { HOME: fakeRoom("HOME", {}, { controller: { my: true, level: 3 }, energyCapacityAvailable: 800 }) };
    mockGame().spawns = {
      S: { spawning: null, room: { name: "HOME", energyAvailable: 800, energyCapacityAvailable: 800 }, spawnCreep }
    };
    mockGame().creeps = {
      h1: { memory: { role: "harvester", home: "HOME" } },
      h2: { memory: { role: "harvester", home: "HOME" } },
      u1: { memory: { role: "upgrader", home: "HOME" } },
      b1: { memory: { role: "builder", home: "HOME" } }
    };
    mockGame().time = 100;
    mockMemory().intel = {};
    mockMemory().expansion = { from: "HOME", target: "N1", since: 0 };

    require("spawning").runSpawning();

    expect(spawnCreep).toHaveBeenCalledWith(["claim", "move"], "claimer-HOME-100", {
      memory: { role: "claimer", home: "HOME", target: "N1" }
    });
  });
});
