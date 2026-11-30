import { cachedPerTick } from "./tickCache";

/** Wrogie creepy w pokoju: jedno `find` na pokój na tick, niezależnie od liczby pytających. */
export function hostilesIn(room: Room): Creep[] {
  return cachedPerTick(`hostiles:${room.name}`, () => room.find(FIND_HOSTILE_CREEPS));
}
