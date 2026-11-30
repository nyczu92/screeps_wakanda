import { TaskBoard } from "./taskBoard";

export const board = new TaskBoard();

const PLAN_INTERVAL = 5; // ticków; add() jest idempotentne, więc rzadsze skanowanie pokoju oszczędza CPU

/** Zamienia stan świata na zadania: napełnij spawn/extensiony, zbuduj place budowy. */
export function planTasks(): void {
  if (Game.time % PLAN_INTERVAL !== 0) return;

  for (const room of Object.values(Game.rooms)) {
    if (!room.controller || !room.controller.my) continue;

    const needEnergy = room.find(FIND_MY_STRUCTURES, {
      filter: s =>
        (s.structureType === STRUCTURE_SPAWN || s.structureType === STRUCTURE_EXTENSION) &&
        (s as StructureSpawn | StructureExtension).store.getFreeCapacity(RESOURCE_ENERGY) > 0
    });
    for (const s of needEnergy) {
      board.add({
        id: `refill:${s.id}`,
        kind: "refill",
        room: room.name,
        targetId: s.id,
        priority: s.structureType === STRUCTURE_SPAWN ? 0 : 1
      });
    }

    for (const site of room.find(FIND_MY_CONSTRUCTION_SITES)) {
      board.add({ id: `build:${site.id}`, kind: "build", room: room.name, targetId: site.id, priority: 2 });
    }
  }
}
