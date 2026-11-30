import { TaskBoard } from "./taskBoard";

export const board = new TaskBoard();

/** Co budować najpierw: spawn, potem ekonomia (kontenery) i obrona (wieża), potem extensiony, na końcu drogi. */
export function buildPriority(type: string | undefined): number {
  switch (type) {
    case "spawn":
      return 0;
    case "container":
    case "tower":
      return 1;
    case "road":
      return 3;
    default:
      return 2;
  }
}

const PLAN_INTERVAL = 5; // ticków; add() jest idempotentne, więc rzadsze skanowanie pokoju oszczędza CPU

/** Zamienia stan świata na zadania: napełnij spawn/extensiony, zbuduj place budowy. */
export function planTasks(): void {
  if (Game.time % PLAN_INTERVAL !== 0) return;

  for (const room of Object.values(Game.rooms)) {
    if (!room.controller || !room.controller.my) continue;

    const needEnergy = room.find(FIND_MY_STRUCTURES, {
      filter: s =>
        (s.structureType === STRUCTURE_SPAWN ||
          s.structureType === STRUCTURE_EXTENSION ||
          s.structureType === STRUCTURE_TOWER) &&
        (s as StructureSpawn | StructureExtension | StructureTower).store.getFreeCapacity(RESOURCE_ENERGY) > 0
    });
    for (const s of needEnergy) {
      board.add({
        id: `refill:${s.id}`,
        kind: "refill",
        room: room.name,
        targetId: s.id,
        // spawn i wieża przed extensionami: bez spawnu nie ma creepów, bez wieży nie ma obrony
        priority: s.structureType === STRUCTURE_EXTENSION ? 1 : 0
      });
    }

    for (const site of room.find(FIND_MY_CONSTRUCTION_SITES)) {
      board.add({
        id: `build:${site.id}`,
        kind: "build",
        room: room.name,
        targetId: site.id,
        priority: buildPriority(site.structureType)
      });
    }
  }
}
