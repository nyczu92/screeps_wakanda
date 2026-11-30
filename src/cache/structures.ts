import { cachedPerTick } from "./tickCache";

/** Własne place budowy w pokoju: jedno `find` na pokój na tick. */
export function constructionSitesIn(room: Room): ConstructionSite[] {
  return cachedPerTick(`sites:${room.name}`, () => room.find(FIND_MY_CONSTRUCTION_SITES));
}

/** Kontenery w pokoju: jedno `find` na pokój na tick, współdzielone przez górników, nosicieli i demand. */
export function containersIn(room: Room): StructureContainer[] {
  return cachedPerTick(`containers:${room.name}`, () =>
    room.find(FIND_STRUCTURES, { filter: s => s.structureType === STRUCTURE_CONTAINER })
  ) as StructureContainer[];
}
