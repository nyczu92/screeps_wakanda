import { assignedSource } from "cache/sources";
import { board } from "tasks";

// reusePath: creep trzyma wyliczoną ścieżkę i nie liczy jej co tick (domyślnie 5).
export const MOVE_OPTS = { reusePath: 10 };

export function isEmpty(creep: Creep): boolean {
  return creep.store.getUsedCapacity() === 0;
}

export function isFull(creep: Creep): boolean {
  return creep.store.getFreeCapacity() === 0;
}

/** Ta sama pozycja w obrębie jednego pokoju (porównanie po współrzędnych, bez zależności od API gry). */
export function samePos(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  return a.x === b.x && a.y === b.y;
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

/**
 * Zanieś energię do celu z tablicy zadań (`refill`). Gdy nie ma zadań, wywołaj `whenIdle`
 * (harvester pomaga w upgrade, nosiciel czeka).
 */
export function deliverEnergy(creep: Creep, whenIdle: (creep: Creep) => void): void {
  const task = board.claim(creep.name, ["refill"], creep.room.name);
  if (!task) {
    whenIdle(creep);
    return;
  }
  const target = Game.getObjectById(task.targetId as Id<StructureSpawn | StructureExtension | StructureTower>);
  if (!target || target.store.getFreeCapacity(RESOURCE_ENERGY) === 0) {
    board.complete(creep.name); // nieaktualne: następny tick weźmie kolejne
    return;
  }
  if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
    creep.moveTo(target, MOVE_OPTS);
  }
}
