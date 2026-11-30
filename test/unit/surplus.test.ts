import { economyDemand } from "../../src/economy/demand";
import { fullestContainer, totalEnergy } from "../../src/economy/containers";
import { runStateMachine } from "../../src/fsm/stateMachine";
import { builder } from "../../src/roles/builder";
import { upgrader } from "../../src/roles/upgrader";
import { emptyCounts } from "../../src/spawning/planner";
import { fakeCreep, fakeRoom, mockGame } from "../helpers";

const container = (energy: number, x = 11, y = 10) => ({
  pos: { x, y },
  structureType: "container",
  store: { getUsedCapacity: () => energy }
});

/** Pokój z kontenerami i ustawionym stanem energii bazy (spawn + extensiony). */
function roomWith(name: string, containers: unknown[], available: number, capacity = 300) {
  return fakeRoom(
    name,
    { [FIND_STRUCTURES]: containers, [FIND_SOURCES]: [{ id: "s1", pos: { x: 10, y: 10 } }] },
    { energyAvailable: available, energyCapacityAvailable: capacity }
  );
}

describe("container helpers", () => {
  it("totalEnergy sums every container", () => {
    expect(totalEnergy([container(100), container(250), container(0)])).toBe(350);
    expect(totalEnergy([])).toBe(0);
  });

  it("fullestContainer picks the biggest stock", () => {
    const big = container(900);
    expect(fullestContainer([container(10), big])).toBe(big);
  });
});

describe("gathering energy for upgrading and building", () => {
  const source = { id: "s1", pos: { x: 10, y: 10 } };

  beforeEach(() => {
    mockGame().getObjectById.mockReturnValue(source);
  });

  it("takes surplus from a container when the base is full", () => {
    const stock = container(800);
    const creep = fakeCreep({ name: "u1", state: "harvest", used: 0, free: 50, room: roomWith("G-full", [stock], 300) });
    creep.memory.sourceId = "s1";

    runStateMachine(creep, upgrader);

    expect(creep.withdraw).toHaveBeenCalledWith(stock, "energy");
    expect(creep.harvest).not.toHaveBeenCalled();
  });

  it("walks to the container when out of range", () => {
    const stock = container(800);
    const creep = fakeCreep({
      name: "u1",
      state: "harvest",
      used: 0,
      free: 50,
      room: roomWith("G-walk", [stock], 300),
      withdraw: jest.fn(() => -9)
    });
    creep.memory.sourceId = "s1";

    runStateMachine(creep, upgrader);

    expect(creep.moveTo).toHaveBeenCalledWith(stock, { reusePath: 10 });
  });

  it("mines on its own while the spawn still needs energy, leaving containers to the haulers", () => {
    const creep = fakeCreep({ name: "u1", state: "harvest", used: 0, free: 50, room: roomWith("G-hungry", [container(800)], 120) });
    creep.memory.sourceId = "s1";

    runStateMachine(creep, upgrader);

    expect(creep.withdraw).not.toHaveBeenCalled();
    expect(creep.harvest).toHaveBeenCalledWith(source);
  });

  it("mines on its own when the container holds too little to be worth the trip", () => {
    const creep = fakeCreep({ name: "u1", state: "harvest", used: 0, free: 50, room: roomWith("G-low", [container(40)], 300) });
    creep.memory.sourceId = "s1";

    runStateMachine(creep, upgrader);

    expect(creep.withdraw).not.toHaveBeenCalled();
    expect(creep.harvest).toHaveBeenCalled();
  });

  it("builders use the same surplus", () => {
    const stock = container(500);
    const creep = fakeCreep({ name: "b1", state: "harvest", used: 0, free: 50, room: roomWith("G-build", [stock], 300) });
    creep.memory.sourceId = "s1";

    runStateMachine(creep, builder);

    expect(creep.withdraw).toHaveBeenCalledWith(stock, "energy");
  });
});

describe("upgrader demand from surplus", () => {
  it("adds one upgrader per 1500 stored energy while the base is full", () => {
    expect(economyDemand(roomWith("D-1", [container(1400)], 300), emptyCounts()).upgrader).toBeUndefined();
    expect(economyDemand(roomWith("D-2", [container(1500)], 300), emptyCounts()).upgrader).toBe(2);
    expect(economyDemand(roomWith("D-3", [container(1500), container(1600)], 300), emptyCounts()).upgrader).toBe(3);
  });

  it("is capped", () => {
    expect(economyDemand(roomWith("D-cap", [container(99999)], 300), emptyCounts()).upgrader).toBe(4);
  });

  it("ignores stored energy while the spawn still needs refilling", () => {
    expect(economyDemand(roomWith("D-hungry", [container(5000)], 100), emptyCounts()).upgrader).toBeUndefined();
  });
});
