import { assignedSource } from "cache/sources";

// reusePath: creep trzyma wyliczoną ścieżkę i nie liczy jej co tick (domyślnie 5).
export const MOVE_OPTS = { reusePath: 10 };

export function isEmpty(creep: Creep): boolean {
  return creep.store.getUsedCapacity() === 0;
}

export function isFull(creep: Creep): boolean {
  return creep.store.getFreeCapacity() === 0;
}

export function harvestSource(creep: Creep): void {
  const source = assignedSource(creep);
  if (source && creep.harvest(source) === ERR_NOT_IN_RANGE) {
    creep.moveTo(source, MOVE_OPTS);
  }
}

export function upgradeController(creep: Creep): void {
  const controller = creep.room.controller;
  if (controller && creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
    creep.moveTo(controller, MOVE_OPTS);
  }
}
