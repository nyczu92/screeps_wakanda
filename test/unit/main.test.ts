import { loop } from "../../src/main";
import { mockGame, mockMemory } from "../helpers";

describe("main loop", () => {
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
});
