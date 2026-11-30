export function isEmpty(creep: Creep): boolean {
  return creep.store.getUsedCapacity() === 0;
}

export function isFull(creep: Creep): boolean {
  return creep.store.getFreeCapacity() === 0;
}

export function harvestNearest(creep: Creep): void {
  const source = creep.pos.findClosestByPath(FIND_SOURCES_ACTIVE);
  if (source && creep.harvest(source) === ERR_NOT_IN_RANGE) {
    creep.moveTo(source);
  }
}

export function upgradeController(creep: Creep): void {
  const controller = creep.room.controller;
  if (controller && creep.upgradeController(controller) === ERR_NOT_IN_RANGE) {
    creep.moveTo(controller);
  }
}
