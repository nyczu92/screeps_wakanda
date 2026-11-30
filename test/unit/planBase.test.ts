import { fakeRoom, mockGame } from "../helpers";

describe("planBase (mocked room)", () => {
  function load() {
    jest.resetModules(); // moduły cache'ują siatki i źródła pokoi
    return require("planning").planBase as () => void;
  }

  const terrain = { get: (x: number, y: number) => (x === 0 || y === 0 || x === 49 || y === 49 ? 1 : 0) };
  const spawnPos = { x: 25, y: 25 };

  function makeRoom(opts: { name: string; level: number; structures?: any[]; sites?: any[] }) {
    return fakeRoom(
      opts.name,
      {
        [FIND_MY_SPAWNS]: [{ pos: spawnPos }],
        [FIND_MY_CONSTRUCTION_SITES]: opts.sites ?? [],
        [FIND_STRUCTURES]: [{ pos: spawnPos, structureType: "spawn" }, ...(opts.structures ?? [])],
        [FIND_SOURCES]: [{ id: "s1", pos: { x: 10, y: 10 } }]
      },
      {
        controller: { my: true, level: opts.level, pos: { x: 40, y: 40 } },
        getTerrain: () => terrain,
        createConstructionSite: jest.fn(() => 0)
      }
    );
  }

  function run(room: any, time = 100) {
    mockGame().rooms = { [room.name]: room };
    mockGame().time = time;
    load()();
  }

  it("builds a container, then the tower, then extensions, capped by active sites", () => {
    const room = makeRoom({ name: "W1N1", level: 3 });
    run(room);

    const calls = room.createConstructionSite.mock.calls;
    expect(calls).toHaveLength(5);
    expect(calls[0][2]).toBe("container");
    expect(Math.max(Math.abs(calls[0][0] - 10), Math.abs(calls[0][1] - 10))).toBe(1);
    expect(calls[1][2]).toBe("tower");
    expect(calls.slice(2).every((c: any[]) => c[2] === "extension")).toBe(true);
  });

  it("uses only the remaining site budget", () => {
    const room = makeRoom({ name: "W2N2", level: 3, sites: [{ pos: { x: 1, y: 1 }, structureType: "road" }, { pos: { x: 2, y: 1 }, structureType: "road" }, { pos: { x: 3, y: 1 }, structureType: "road" }, { pos: { x: 4, y: 1 }, structureType: "road" }] });
    run(room);
    expect(room.createConstructionSite).toHaveBeenCalledTimes(1);
  });

  it("does nothing at controller level 1", () => {
    const room = makeRoom({ name: "W3N3", level: 1 });
    run(room);
    expect(room.createConstructionSite).not.toHaveBeenCalled();
  });

  it("does nothing in a room without a spawn", () => {
    const room = makeRoom({ name: "W5N5", level: 3 });
    room.find.mockImplementation(() => []);
    run(room);
    expect(room.createConstructionSite).not.toHaveBeenCalled();
  });

  it("does not plan on off-interval ticks", () => {
    const room = makeRoom({ name: "W4N4", level: 3 });
    run(room, 101);
    expect(room.find).not.toHaveBeenCalled();
  });
});
