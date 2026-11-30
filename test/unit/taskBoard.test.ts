import { Task, TaskBoard } from "../../src/tasks/taskBoard";

const R = "W1N1";

const task = (id: string, priority: number, kind: Task["kind"] = "refill", room = R): Task => ({
  id,
  kind,
  room,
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
    expect(b.claim("c1", ["refill"], R)?.id).toBe("high");
    expect(b.claim("c2", ["refill"], R)?.id).toBe("low");
    expect(b.claim("c3", ["refill"], R)).toBeUndefined();
  });

  it("returns the same task to a creep that already holds one", () => {
    const b = new TaskBoard();
    b.add(task("a", 1));
    b.add(task("b", 0));
    const first = b.claim("c1", ["refill"], R);
    expect(b.claim("c1", ["refill"], R)?.id).toBe(first?.id);
  });

  it("only claims the requested kinds", () => {
    const b = new TaskBoard();
    b.add(task("site", 0, "build"));
    expect(b.claim("c1", ["refill"], R)).toBeUndefined();
    expect(b.claim("c1", ["build"], R)?.id).toBe("site");
  });

  it("never hands out a task from another room", () => {
    const b = new TaskBoard();
    b.add(task("far", 0, "refill", "W9N9"));
    expect(b.claim("c1", ["refill"], R)).toBeUndefined();
    expect(b.claim("c2", ["refill"], "W9N9")?.id).toBe("far");
  });

  it("gives a task back when the creep is claiming in a different room", () => {
    const b = new TaskBoard();
    b.add(task("home", 0, "refill", R));
    expect(b.claim("c1", ["refill"], R)?.id).toBe("home");
    expect(b.claim("c1", ["refill"], "W2N2")).toBeUndefined();
    expect(b.claim("c2", ["refill"], R)?.id).toBe("home"); // wróciło do kolejki
  });

  it("release puts the task back so another creep can take it", () => {
    const b = new TaskBoard();
    b.add(task("a", 1));
    b.claim("dead", ["refill"], R);
    b.release("dead");
    expect(b.claim("c2", ["refill"], R)?.id).toBe("a");
  });

  it("complete lets the planner re-add the same task later", () => {
    const b = new TaskBoard();
    b.add(task("a", 1));
    b.claim("c1", ["refill"], R);
    expect(b.add(task("a", 1))).toBe(false); // jeszcze przypisane
    b.complete("c1");
    expect(b.add(task("a", 1))).toBe(true);
  });
});
