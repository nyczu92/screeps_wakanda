import { mockGame } from "../helpers";

describe("memoryHack", () => {
  function load() {
    jest.resetModules(); // moduł trzyma stan między tickami
    return require("cache/memoryHack").memoryHack as () => void;
  }

  afterEach(() => {
    delete (global as any).RawMemory;
  });

  it("does nothing when RawMemory is not available", () => {
    expect(() => load()()).not.toThrow();
  });

  it("reuses the parsed Memory object on the next consecutive tick", () => {
    const parsed = { creeps: { a: {} } };
    (global as any).RawMemory = { _parsed: parsed };
    (global as any).Memory = parsed;
    const memoryHack = load();

    mockGame().time = 100;
    memoryHack(); // pierwszy tick: tylko zapamiętuje

    (global as any).Memory = { creeps: {} }; // "nowy parse" z silnika
    mockGame().time = 101;
    memoryHack();

    expect((global as any).Memory).toBe(parsed);
    expect((global as any).RawMemory._parsed).toBe(parsed);
  });

  it("does not reuse the cache after a skipped tick (global could be stale)", () => {
    const parsed = { creeps: {} };
    (global as any).RawMemory = { _parsed: parsed };
    (global as any).Memory = parsed;
    const memoryHack = load();

    mockGame().time = 100;
    memoryHack();
    const fresh = { creeps: { fresh: {} } };
    (global as any).Memory = fresh;
    (global as any).RawMemory._parsed = fresh;
    mockGame().time = 103;
    memoryHack();

    expect((global as any).Memory).toBe(fresh);
  });
});
