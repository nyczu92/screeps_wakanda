import { runStateMachine } from "../../src/fsm/stateMachine";
import { harvester } from "../../src/roles/harvester";
import { board, planTasks } from "../../src/tasks";
import { fakeCreep, mockGame } from "../helpers";

const refill = (id: string) => ({ id: `refill:${id}`, kind: "refill" as const, room: "W1N1", targetId: id, priority: 0 });

// board to singleton modułu: po każdym teście opróżniamy go, żeby testy nie przeciekały na siebie
function drainBoard() {
  while (board.claim("cleanup", ["refill", "build"], "W1N1")) board.complete("cleanup");
}

describe("harvester roles (mocked Game)", () => {
  afterEach(drainBoard);

  it("moves toward the refill target when out of range", () => {
    const target = { store: { getFreeCapacity: () => 50 } };
    mockGame().getObjectById.mockReturnValue(target);
    board.add(refill("spawn1"));
    const creep = fakeCreep({ name: "h1", state: "deliver", used: 50, free: 0, transfer: jest.fn(() => -9) });

    runStateMachine(creep, harvester);

    expect(creep.transfer).toHaveBeenCalledWith(target, "energy");
    expect(creep.moveTo).toHaveBeenCalledWith(target, { reusePath: 10 });
  });

  it("drops a task whose target is already full instead of transferring", () => {
    mockGame().getObjectById.mockReturnValue({ store: { getFreeCapacity: () => 0 } });
    board.add(refill("spawn1"));
    const creep = fakeCreep({ name: "h1", state: "deliver", used: 50, free: 0 });

    runStateMachine(creep, harvester);

    expect(creep.transfer).not.toHaveBeenCalled();
    expect(board.add(refill("spawn1"))).toBe(true); // zadanie zakończone, planner może je odtworzyć
  });

  it("upgrades the controller when there are no tasks", () => {
    const creep = fakeCreep({ name: "h1", state: "deliver", used: 50, free: 0 });

    runStateMachine(creep, harvester);

    expect(creep.upgradeController).toHaveBeenCalledWith(creep.room.controller);
  });

  it("goes back to harvesting once its store is empty", () => {
    const source = { id: "src1", pos: { x: 1, y: 1 } };
    mockGame().getObjectById.mockReturnValue(source);
    const room = { name: "W1N1", find: jest.fn(() => [source]), controller: {} };
    const creep = fakeCreep({ name: "h1", state: "deliver", used: 0, free: 50, room });

    runStateMachine(creep, harvester);

    expect(creep.memory.state).toBe("harvest");
    expect(creep.harvest).toHaveBeenCalledWith(source);
  });

  it("assigns a source once and does not search the room again", () => {
    const source = { id: "src1", pos: { x: 1, y: 1 } };
    mockGame().getObjectById.mockReturnValue(source);
    const room = { name: "W1N1-cache", find: jest.fn(() => [source]), controller: {} };
    const creep = fakeCreep({ name: "h1", state: "harvest", used: 0, free: 50, room });

    runStateMachine(creep, harvester);
    runStateMachine(creep, harvester);

    expect(creep.memory.sourceId).toBe("src1");
    expect(room.find).toHaveBeenCalledTimes(1); // drugi tick korzysta z cache
  });
});

describe("planTasks (mocked rooms)", () => {
  afterEach(() => {
    ["x", "y"].forEach(name => board.complete(name));
    drainBoard();
  });

  function ownedRoom() {
    return {
      name: "W1N1",
      controller: { my: true },
      find: jest.fn((type: number) =>
        type === FIND_MY_STRUCTURES ? [{ id: "s1", structureType: "spawn" }] : [{ id: "cs1" }]
      )
    };
  }

  it("turns room state into refill and build tasks", () => {
    mockGame().rooms = { W1N1: ownedRoom() };
    mockGame().time = 100;

    planTasks();

    expect(board.claim("x", ["refill"], "W1N1")?.id).toBe("refill:s1");
    expect(board.claim("y", ["build"], "W1N1")?.id).toBe("build:cs1");
  });

  it("skips planning on ticks that are not a multiple of the interval", () => {
    const room = ownedRoom();
    mockGame().rooms = { W1N1: room };
    mockGame().time = 101;

    planTasks();

    expect(room.find).not.toHaveBeenCalled();
  });
});
