import { cachedPerTick } from "./tickCache";

/** Kontenery w pokoju: jedno `find` na pokój na tick, współdzielone przez górników, nosicieli i demand. */
export function containersIn(room: Room): StructureContainer[] {
  return cachedPerTick(`containers:${room.name}`, () =>
    room.find(FIND_STRUCTURES, { filter: s => s.structureType === STRUCTURE_CONTAINER })
  ) as StructureContainer[];
}
