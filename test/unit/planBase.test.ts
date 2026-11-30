import { mockGame } from "../helpers";

describe("planBase (mocked room)", () => {
  function load() {
    jest.resetModules(); // moduł cache'uje siatki pokoi
    return require("planning").planBase as () => void;
  }

  function makeRoom(opts: { name: string; level: number; builtExtensions?: number; sites?: any[] }) {
    const terrain = {
      get: (x: number, y: number) => (x === 0 || y === 0 || x === 49 || y === 49 ? 1 : 0)
    };
    const spawnPos = { x: 25, y: 25 };
    const room: any = {
      name: opts.name,
      controller: { my: true, level: opts.level, pos: { x: 40, y: 40 } },
      getTerrain: () => terrain,
      createConstructionSite: jest.fn(() => 0),
      find: jest.fn((type: number) => {
        switch (type) {
          case FIND_MY_SPAWNS:
            return [{ pos: spawnPos }];
          case FIND_MY_STRUCTURES:
            return Array.from({ length: opts.builtExtensions ?? 0 }, () => ({}));
          case FIND_MY_CONSTRUCTION_SITES:
            return opts.sites ?? [];
          case FIND_STRUCTURES:
            return [{ pos: spawnPos }];
          case FIND_SOURCES:
            return [{ pos: { x: 10, y: 10 } }];
          default:
            return [];
        }
      })
    };
    return room;
  }

  it("places extensions up to the controller limit, capped by active sites", () => {
    const room = makeRoom({ name: "W1N1", level: 3 }); // limit 10, ale max 5 placów naraz
    mockGame().rooms = { W1N1: room };
    mockGame().time = 100;

    load()();

    expect(room.createConstructionSite).toHaveBeenCalledTimes(5);
    for (const [x, y, type] of room.createConstructionSite.mock.calls) {
      expect(type).toBe("extension");
      expect(Math.max(Math.abs(x - 25), Math.abs(y - 25))).toBeGreaterThanOrEqual(2);
    }
  });

  it("places only what is still missing", () => {
    const room = makeRoom({ name: "W2N2", level: 2, builtExtensions: 4 }); // limit 5, zbudowane 4
    mockGame().rooms = { W2N2: room };
    mockGame().time = 100;

    load()();

    expect(room.createConstructionSite).toHaveBeenCalledTimes(1);
  });

  it("does nothing at controller level 1", () => {
    const room = makeRoom({ name: "W3N3", level: 1 });
    mockGame().rooms = { W3N3: room };
    mockGame().time = 100;

    load()();

    expect(room.createConstructionSite).not.toHaveBeenCalled();
  });

  it("does not plan on off-interval ticks", () => {
    const room = makeRoom({ name: "W4N4", level: 3 });
    mockGame().rooms = { W4N4: room };
    mockGame().time = 101;

    load()();

    expect(room.find).not.toHaveBeenCalled();
  });
});
