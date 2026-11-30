import { assignedSource } from "cache/sources";
import { containersIn } from "cache/structures";
import { fullestContainer } from "economy/containers";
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

/** Baza jest "pełna", gdy spawn i extensiony nie potrzebują już energii: wtedy nadwyżka może iść na rozwój. */
export function baseIsFull(room: Room): boolean {
  return room.energyAvailable >= room.energyCapacityAvailable;
}

/** Tyle energii musi leżeć w kontenerze, żeby warto było po nią iść (zamiast kopać samemu). */
export const MIN_WITHDRAW = 100;

/**
 * Zdobądź energię na rozwój (upgrade, budowa). Gdy baza jest pełna, a w kontenerach leży nadwyżka, bierzemy ją stamtąd:
 * to jedyny sposób, żeby nadwyżka z górników i nosicieli się nie marnowała. W przeciwnym razie kopiemy sami,
 * a spawn zachowuje pierwszeństwo do energii z kontenerów (zabiera ją nosiciel).
 */
export function gatherEnergy(creep: Creep): void {
  if (baseIsFull(creep.room)) {
    const container = fullestContainer(containersIn(creep.room));
    if (container && container.store.getUsedCapacity(RESOURCE_ENERGY) >= MIN_WITHDRAW) {
      if (creep.withdraw(container, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) creep.moveTo(container, MOVE_OPTS);
      return;
    }
  }
  harvestSource(creep);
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
