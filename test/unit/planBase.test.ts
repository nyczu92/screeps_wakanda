import { fakeRoom, mockGame } from "../helpers";

describe("planBase (mocked room)", () => {
  function load() {
    jest.resetModules(); // moduły cache'ują siatki i źródła pokoi
    return require("planning").planBase as () => void;
  }

  const terrain = { get: (x: number, y: number) => (x === 0 || y === 0 || x === 49 || y === 49 ? 1 : 0) };
  const spawnPos = { x: 25, y: 25 };

  function makeRoom(opts: { name: string; level: number; structures?: any[]; sites?: any[]; noSpawn?: boolean }) {
    return fakeRoom(
      opts.name,
      {
        [FIND_MY_SPAWNS]: opts.noSpawn ? [] : [{ pos: spawnPos }],
        [FIND_MY_CONSTRUCTION_SITES]: opts.sites ?? [],
        [FIND_STRUCTURES]: [...(opts.noSpawn ? [] : [{ pos: spawnPos, structureType: "spawn" }]), ...(opts.structures ?? [])],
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
    expect(calls).toHaveLength(6); // kontener spoza limitu + 5 placów w limicie
    expect(calls[0][2]).toBe("container");
    expect(Math.max(Math.abs(calls[0][0] - 10), Math.abs(calls[0][1] - 10))).toBe(1);
    expect(calls[1][2]).toBe("tower");
    expect(calls.slice(2).every((c: any[]) => c[2] === "extension")).toBe(true);
  });

  it("uses only the remaining site budget", () => {
    const room = makeRoom({ name: "W2N2", level: 3, sites: [{ pos: { x: 1, y: 1 }, structureType: "road" }, { pos: { x: 2, y: 1 }, structureType: "road" }, { pos: { x: 3, y: 1 }, structureType: "road" }, { pos: { x: 4, y: 1 }, structureType: "road" }] });
    run(room);
    // 4 z 5 miejsc zajęte: jeden plac w limicie plus kontener spoza limitu
    expect(room.createConstructionSite).toHaveBeenCalledTimes(2);
  });

  it("lets a container through even when the site limit is already used by older sites", () => {
    const sites = Array.from({ length: 5 }, (_, i) => ({ pos: { x: 30 + i * 2, y: 30 }, structureType: "extension" }));
    const room = makeRoom({ name: "W9N9", level: 2, sites });
    run(room);

    const types = room.createConstructionSite.mock.calls.map((c: any[]) => c[2]);
    expect(types).toEqual(["container"]); // extensiony czekają, kontener nie
  });

  it("describePlan shows the plan without creating anything and without waiting for the interval", () => {
    const room = makeRoom({ name: "W8N8", level: 2 });
    mockGame().rooms = { W8N8: room };
    mockGame().time = 101; // poza interwałem planBase
    jest.resetModules();
    const text = (require("planning").describePlan as () => string)();

    expect(text).toContain("W8N8 RCL2");
    expect(text).toContain("container@");
    expect(text).toContain("extension@");
    expect(room.createConstructionSite).not.toHaveBeenCalled();
  });

  it("logs a site that the game refused to create", () => {
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);
    const room = makeRoom({ name: "W7N7", level: 2 });
    room.createConstructionSite.mockReturnValue(-7);
    run(room);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("failed with code -7"));
    log.mockRestore();
  });

  it("does nothing at controller level 1", () => {
    const room = makeRoom({ name: "W3N3", level: 1 });
    run(room);
    expect(room.createConstructionSite).not.toHaveBeenCalled();
  });

  it("places the first spawn site in a freshly claimed room without a spawn", () => {
    const room = makeRoom({ name: "W5N5", level: 1, noSpawn: true });
    run(room);

    expect(room.createConstructionSite).toHaveBeenCalledTimes(1);
    const [x, y, type] = room.createConstructionSite.mock.calls[0];
    expect(type).toBe("spawn");
    // z dala od ścian, źródła (10,10) i kontrolera (40,40), ale w pokoju
    expect(x).toBeGreaterThan(2);
    expect(y).toBeGreaterThan(2);
    expect(Math.max(Math.abs(x - 10), Math.abs(y - 10))).toBeGreaterThan(1);
  });

  it("does not queue a second spawn site while one is already waiting to be built", () => {
    const site = { pos: { x: 20, y: 20 }, structureType: "spawn" };
    const room = makeRoom({ name: "W6N6", level: 1, noSpawn: true, sites: [site] });
    run(room);
    expect(room.createConstructionSite).not.toHaveBeenCalled();
  });

  it("does not plan on off-interval ticks", () => {
    const room = makeRoom({ name: "W4N4", level: 3 });
    run(room, 101);
    expect(room.find).not.toHaveBeenCalled();
  });
});
