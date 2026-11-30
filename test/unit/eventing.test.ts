import { defendersWanted, isUnderAttack, registerDefense, resetThreats } from "../../src/eventing/defense";
import { EventBus } from "../../src/eventing/eventBus";
import { registerLogger } from "../../src/eventing/logger";
import { RoomMonitor } from "../../src/eventing/roomMonitor";

describe("EventBus", () => {
  it("delivers payloads to every subscriber of that event only", () => {
    const bus = new EventBus();
    const spotted = jest.fn();
    const cleared = jest.fn();
    bus.on("hostileSpotted", spotted);
    bus.on("hostilesCleared", cleared);

    bus.emit("hostileSpotted", { room: "W1N1", count: 2 });

    expect(spotted).toHaveBeenCalledWith({ room: "W1N1", count: 2 });
    expect(cleared).not.toHaveBeenCalled();
  });

  it("stops delivering after unsubscribe", () => {
    const bus = new EventBus();
    const handler = jest.fn();
    const off = bus.on("hostilesCleared", handler);
    off();
    bus.emit("hostilesCleared", { room: "W1N1" });
    expect(handler).not.toHaveBeenCalled();
  });

  it("isolates a failing handler from the others", () => {
    const bus = new EventBus();
    const log = jest.spyOn(console, "log").mockImplementation(() => undefined);
    const after = jest.fn();
    bus.on("hostilesCleared", () => {
      throw new Error("boom");
    });
    bus.on("hostilesCleared", after);

    expect(() => bus.emit("hostilesCleared", { room: "W1N1" })).not.toThrow();
    expect(after).toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.stringContaining("boom"));
    log.mockRestore();
  });

  it("allows a handler to unsubscribe itself while being called", () => {
    const bus = new EventBus();
    const second = jest.fn();
    const off: () => void = bus.on("hostilesCleared", () => off());
    bus.on("hostilesCleared", second);
    bus.emit("hostilesCleared", { room: "a" });
    expect(second).toHaveBeenCalledTimes(1);
  });
});

describe("RoomMonitor", () => {
  function setup() {
    const bus = new EventBus();
    const events: Array<[string, unknown]> = [];
    bus.on("hostileSpotted", e => events.push(["spotted", e]));
    bus.on("hostilesCleared", e => events.push(["cleared", e]));
    bus.on("controllerUpgraded", e => events.push(["level", e]));
    return { monitor: new RoomMonitor(bus), events };
  }

  it("emits only on changes, not every tick", () => {
    const { monitor, events } = setup();
    monitor.update({ A: { hostiles: 0, level: 1 } });
    monitor.update({ A: { hostiles: 2, level: 1 } });
    monitor.update({ A: { hostiles: 2, level: 1 } });
    monitor.update({ A: { hostiles: 0, level: 1 } });
    monitor.update({ A: { hostiles: 0, level: 1 } });
    expect(events).toEqual([
      ["spotted", { room: "A", count: 2 }],
      ["cleared", { room: "A" }]
    ]);
  });

  it("reports hostiles already present on first sight (e.g. after a global reset)", () => {
    const { monitor, events } = setup();
    monitor.update({ A: { hostiles: 1, level: 3 } });
    expect(events).toEqual([["spotted", { room: "A", count: 1 }]]);
  });

  it("reports growing enemy numbers but not shrinking ones", () => {
    const { monitor, events } = setup();
    monitor.update({ A: { hostiles: 1, level: 1 } });
    monitor.update({ A: { hostiles: 3, level: 1 } });
    monitor.update({ A: { hostiles: 2, level: 1 } });
    expect(events.map(e => e[0])).toEqual(["spotted", "spotted"]);
  });

  it("emits controllerUpgraded when the level rises", () => {
    const { monitor, events } = setup();
    monitor.update({ A: { hostiles: 0, level: 1 } });
    monitor.update({ A: { hostiles: 0, level: 2 } });
    expect(events).toEqual([["level", { room: "A", level: 2 }]]);
  });

  it("tracks rooms independently and forgets lost rooms", () => {
    const { monitor, events } = setup();
    monitor.update({ A: { hostiles: 1, level: 1 }, B: { hostiles: 0, level: 1 } });
    monitor.update({ B: { hostiles: 0, level: 1 } }); // A utracony
    monitor.update({ A: { hostiles: 1, level: 1 }, B: { hostiles: 0, level: 1 } });
    expect(events.filter(e => e[0] === "spotted")).toHaveLength(2);
  });
});

describe("defense subscriber", () => {
  afterEach(resetThreats);

  it("wants defenders only while hostiles are present, capped at 3", () => {
    const bus = new EventBus();
    registerDefense(bus);
    expect(defendersWanted("A")).toBe(0);

    bus.emit("hostileSpotted", { room: "A", count: 2 });
    expect(defendersWanted("A")).toBe(2);
    expect(isUnderAttack("A")).toBe(true);
    expect(defendersWanted("B")).toBe(0);

    bus.emit("hostileSpotted", { room: "A", count: 9 });
    expect(defendersWanted("A")).toBe(3);

    bus.emit("hostilesCleared", { room: "A" });
    expect(defendersWanted("A")).toBe(0);
    expect(isUnderAttack("A")).toBe(false);
  });

  it("stops reacting once unregistered", () => {
    const bus = new EventBus();
    const off = registerDefense(bus);
    off();
    bus.emit("hostileSpotted", { room: "A", count: 2 });
    expect(defendersWanted("A")).toBe(0);
  });
});

describe("logger subscriber", () => {
  it("writes one line per event, independently of other subscribers", () => {
    const bus = new EventBus();
    const lines: string[] = [];
    registerLogger(bus, l => lines.push(l));
    bus.emit("creepDied", { name: "h1", role: "harvester", room: "W1N1" });
    bus.emit("controllerUpgraded", { room: "W1N1", level: 2 });
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("h1");
    expect(lines[1]).toContain("2");
  });
});
