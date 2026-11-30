import { assert } from "chai";
import { bodyCost, buildBody } from "../../src/spawning/body";
import { planSpawns, TARGETS } from "../../src/spawning/planner";
import { SpawnQueue } from "../../src/spawning/spawnQueue";

const none = { harvester: 0, upgrader: 0, builder: 0 };

describe("buildBody", () => {
  it("returns empty body when budget is below one set", () => {
    assert.deepEqual(buildBody(199), []);
  });

  it("builds one set for 300 energy", () => {
    assert.deepEqual(buildBody(300), ["work", "carry", "move"]);
  });

  it("scales with budget but caps the number of sets", () => {
    assert.equal(buildBody(800).length, 12); // 4 zestawy
    assert.equal(buildBody(100000).length, 15); // limit 5 zestawów
  });

  it("never exceeds the budget", () => {
    for (const budget of [200, 350, 550, 800, 1300]) {
      assert.isAtMost(bodyCost(buildBody(budget)), budget);
    }
  });
});

describe("planSpawns", () => {
  it("queues the missing creeps, most important first", () => {
    const q = new SpawnQueue();
    planSpawns(q, none);
    assert.equal(q.dequeue()?.role, "harvester");
    assert.equal(q.dequeue()?.role, "harvester");
    assert.equal(q.dequeue()?.role, "upgrader");
    assert.equal(q.dequeue()?.role, "builder");
    assert.isUndefined(q.dequeue());
  });

  it("does not duplicate requests that are already queued", () => {
    const q = new SpawnQueue();
    planSpawns(q, none);
    planSpawns(q, none);
    assert.equal(q.countByRole("harvester"), TARGETS.harvester);
  });

  it("requests only the deficit", () => {
    const q = new SpawnQueue();
    planSpawns(q, { harvester: 2, upgrader: 1, builder: 0 });
    assert.equal(q.dequeue()?.role, "builder");
    assert.isUndefined(q.dequeue());
  });
});
