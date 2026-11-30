import { assert } from "chai";
import { runStateMachine, StateMachine } from "../../src/fsm/stateMachine";

type S = "harvest" | "deliver";

function makeMachine(log: string[]): StateMachine<S> {
  return {
    initial: "harvest",
    states: {
      harvest: { transition: c => ((c as any).full ? "deliver" : undefined), act: () => log.push("harvest") },
      deliver: { transition: c => ((c as any).full ? undefined : "harvest"), act: () => log.push("deliver") }
    }
  };
}

const fakeCreep = (full: boolean, state?: string) => ({ full, memory: { state } } as unknown as Creep);

describe("stateMachine", () => {
  it("starts in the initial state when memory has none", () => {
    const log: string[] = [];
    const creep = fakeCreep(false);
    runStateMachine(creep, makeMachine(log));
    assert.deepEqual(log, ["harvest"]);
    assert.equal(creep.memory.state, "harvest");
  });

  it("transitions and acts in the new state within the same tick", () => {
    const log: string[] = [];
    const creep = fakeCreep(true, "harvest");
    runStateMachine(creep, makeMachine(log));
    assert.deepEqual(log, ["deliver"]);
    assert.equal(creep.memory.state, "deliver");
  });

  it("falls back to initial state on unknown state in memory", () => {
    const log: string[] = [];
    const creep = fakeCreep(false, "removed-state");
    runStateMachine(creep, makeMachine(log));
    assert.equal(creep.memory.state, "harvest");
  });
});
