import { runStateMachine } from "../../src/fsm/stateMachine";
import { defender } from "../../src/roles/defender";
import { fakeCreep } from "../helpers";

// Nazwy pokoi są unikalne w testach: lista wrogów jest cache'owana na tick (Game.time stały = 100).
function creepIn(roomName: string, hostiles: any[], overrides: Record<string, unknown> = {}) {
  const room = { name: roomName, find: jest.fn(() => hostiles), controller: {} };
  return fakeCreep({ name: "d1", role: "defender", room, ...overrides });
}

describe("defender role", () => {
  it("stays on guard and does not search for targets when the room is quiet", () => {
    const creep = creepIn("D-quiet", []);
    runStateMachine(creep, defender);
    expect(creep.memory.state).toBe("guard");
    expect(creep.attack).not.toHaveBeenCalled();
    expect(creep.moveTo).not.toHaveBeenCalled();
  });

  it("switches to attack when a hostile shows up and hits it when in range", () => {
    const enemy = { id: "e1" };
    const creep = creepIn("D-attack", [enemy]);
    creep.pos.findClosestByRange.mockReturnValue(enemy);

    runStateMachine(creep, defender);

    expect(creep.memory.state).toBe("attack");
    expect(creep.attack).toHaveBeenCalledWith(enemy);
    expect(creep.moveTo).not.toHaveBeenCalled();
  });

  it("closes the distance when the target is out of range", () => {
    const enemy = { id: "e1" };
    const creep = creepIn("D-chase", [enemy], { attack: jest.fn(() => -9) });
    creep.pos.findClosestByRange.mockReturnValue(enemy);

    runStateMachine(creep, defender);

    expect(creep.moveTo).toHaveBeenCalledWith(enemy, { reusePath: 10 });
  });

  it("returns to guard once the room is clear", () => {
    const creep = creepIn("D-clear", [], { state: "attack" });
    runStateMachine(creep, defender);
    expect(creep.memory.state).toBe("guard");
  });
});
