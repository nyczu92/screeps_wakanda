import { assert } from "chai";
import { Task, TaskBoard } from "../../src/tasks/taskBoard";

const task = (id: string, priority: number, kind: Task["kind"] = "refill"): Task => ({
  id,
  kind,
  targetId: id,
  priority
});

describe("TaskBoard", () => {
  it("ignores duplicate task ids", () => {
    const b = new TaskBoard();
    assert.isTrue(b.add(task("a", 1)));
    assert.isFalse(b.add(task("a", 1)));
  });

  it("hands out the highest priority task first", () => {
    const b = new TaskBoard();
    b.add(task("low", 5));
    b.add(task("high", 0));
    assert.equal(b.claim("c1", ["refill"])?.id, "high");
    assert.equal(b.claim("c2", ["refill"])?.id, "low");
    assert.isUndefined(b.claim("c3", ["refill"]));
  });

  it("returns the same task to a creep that already holds one", () => {
    const b = new TaskBoard();
    b.add(task("a", 1));
    b.add(task("b", 0));
    const first = b.claim("c1", ["refill"]);
    assert.equal(b.claim("c1", ["refill"])?.id, first?.id);
  });

  it("only claims requested kinds", () => {
    const b = new TaskBoard();
    b.add(task("site", 0, "build"));
    assert.isUndefined(b.claim("c1", ["refill"]));
    assert.equal(b.claim("c1", ["build"])?.id, "site");
  });

  it("release puts the task back so another creep can take it", () => {
    const b = new TaskBoard();
    b.add(task("a", 1));
    b.claim("dead", ["refill"]);
    b.release("dead");
    assert.equal(b.claim("c2", ["refill"])?.id, "a");
  });

  it("complete lets the planner re-add the same task later", () => {
    const b = new TaskBoard();
    b.add(task("a", 1));
    b.claim("c1", ["refill"]);
    assert.isFalse(b.add(task("a", 1))); // jeszcze przypisane
    b.complete("c1");
    assert.isTrue(b.add(task("a", 1)));
  });
});
