import { runStateMachine, StateMachine } from "../../src/fsm/stateMachine";
import { fakeCreep } from "../helpers";

type S = "harvest" | "deliver";

function makeMachine(log: string[]): StateMachine<S> {
  return {
    initial: "harvest",
    states: {
      harvest: { transition: c => (c.store.getFreeCapacity() === 0 ? "deliver" : undefined), act: () => log.push("harvest") },
      deliver: { transition: c => (c.store.getUsedCapacity() === 0 ? "harvest" : undefined), act: () => log.push("deliver") }
    }
  };
}

describe("runStateMachine", () => {
  it("starts in the initial state when memory has none", () => {
    const log: string[] = [];
    const creep = fakeCreep({ used: 0, free: 50 });
    runStateMachine(creep, makeMachine(log));
    expect(log).toEqual(["harvest"]);
    expect(creep.memory.state).toBe("harvest");
  });

  it("transitions and acts in the new state within the same tick", () => {
    const log: string[] = [];
    const creep = fakeCreep({ state: "harvest", used: 50, free: 0 });
    runStateMachine(creep, makeMachine(log));
    expect(log).toEqual(["deliver"]);
    expect(creep.memory.state).toBe("deliver");
  });

  it("falls back to the initial state when memory holds an unknown state", () => {
    const log: string[] = [];
    const creep = fakeCreep({ state: "removed-state", used: 0, free: 50 });
    runStateMachine(creep, makeMachine(log));
    expect(creep.memory.state).toBe("harvest");
  });
});
