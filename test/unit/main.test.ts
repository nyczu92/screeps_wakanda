import { loop } from "../../src/main";
import { bus } from "../../src/eventing/eventBus";
import { mockGame, mockMemory } from "../helpers";

describe("main loop", () => {
  beforeEach(() => {
    jest.spyOn(console, "log").mockImplementation(() => undefined); // logger zdarzeń pisze do konsoli
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("exports a loop function that returns void", () => {
    expect(typeof loop).toBe("function");
    expect(loop()).toBeUndefined();
  });

  it("deletes memory of creeps that no longer exist", () => {
    mockMemory().creeps.alive = { role: "unknown" };
    mockMemory().creeps.dead = { role: "unknown" };
    mockGame().creeps.alive = { name: "alive", memory: { role: "unknown" } };

    loop();

    expect(mockMemory().creeps.alive).toBeDefined();
    expect(mockMemory().creeps.dead).toBeUndefined();
  });

  it("announces a dead creep on the event bus", () => {
    const died = jest.fn();
    const off = bus.on("creepDied", died);
    mockMemory().creeps.gone = { role: "harvester", home: "W1N1" };

    loop();

    expect(died).toHaveBeenCalledWith({ name: "gone", role: "harvester", room: "W1N1" });
    off();
  });
});
