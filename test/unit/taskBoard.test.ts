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
    expect(b.add(task("a", 1))).toBe(true);
    expect(b.add(task("a", 1))).toBe(false);
  });

  it("hands out the highest priority task first", () => {
    const b = new TaskBoard();
    b.add(task("low", 5));
    b.add(task("high", 0));
    expect(b.claim("c1", ["refill"])?.id).toBe("high");
    expect(b.claim("c2", ["refill"])?.id).toBe("low");
    expect(b.claim("c3", ["refill"])).toBeUndefined();
  });

  it("returns the same task to a creep that already holds one", () => {
    const b = new TaskBoard();
    b.add(task("a", 1));
    b.add(task("b", 0));
    const first = b.claim("c1", ["refill"]);
    expect(b.claim("c1", ["refill"])?.id).toBe(first?.id);
  });

  it("only claims the requested kinds", () => {
    const b = new TaskBoard();
    b.add(task("site", 0, "build"));
    expect(b.claim("c1", ["refill"])).toBeUndefined();
    expect(b.claim("c1", ["build"])?.id).toBe("site");
  });

  it("release puts the task back so another creep can take it", () => {
    const b = new TaskBoard();
    b.add(task("a", 1));
    b.claim("dead", ["refill"]);
    b.release("dead");
    expect(b.claim("c2", ["refill"])?.id).toBe("a");
  });

  it("complete lets the planner re-add the same task later", () => {
    const b = new TaskBoard();
    b.add(task("a", 1));
    b.claim("c1", ["refill"]);
    expect(b.add(task("a", 1))).toBe(false); // jeszcze przypisane
    b.complete("c1");
    expect(b.add(task("a", 1))).toBe(true);
  });
});
