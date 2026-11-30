import { EventBus } from "./eventBus";

/** Drugi, niezależny subskrybent: zapisuje zdarzenia do konsoli. Obrona o nim nic nie wie. */
export function registerLogger(bus: EventBus, log: (line: string) => void = line => console.log(line)): () => void {
  const tick = () => Game.time;
  const offs = [
    bus.on("hostileSpotted", e => log(`[${tick()}] ${e.room}: wrogowie (${e.count})`)),
    bus.on("hostilesCleared", e => log(`[${tick()}] ${e.room}: zagrożenie minęło`)),
    bus.on("creepDied", e => log(`[${tick()}] zginął ${e.name} (${e.role}${e.room ? ", " + e.room : ""})`)),
    bus.on("controllerUpgraded", e => log(`[${tick()}] ${e.room}: kontroler poziom ${e.level}`))
  ];
  return () => offs.forEach(off => off());
}
