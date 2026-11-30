import { hostilesIn } from "cache/hostiles";

// Naprawiamy dopiero poniżej tego odsetka wytrzymałości: drobne uszczerbki nie warte energii.
const REPAIR_BELOW = 0.8;
// Wieża zachowuje zapas na strzały: nie naprawia, gdy ma mniej energii (strzał kosztuje 10).
const ENERGY_RESERVE = 500;
const REPAIR_INTERVAL = 10; // ticków; szukanie uszkodzonych budowli co tick byłoby marnotrawstwem

/** Najbardziej uszkodzona budowla poniżej progu (czysta funkcja). */
export function pickRepairTarget<T extends { hits: number; hitsMax: number }>(
  structures: T[],
  threshold = REPAIR_BELOW
): T | undefined {
  let best: T | undefined;
  let bestRatio = threshold;
  for (const s of structures) {
    const ratio = s.hits / s.hitsMax;
    if (ratio < bestRatio) {
      best = s;
      bestRatio = ratio;
    }
  }
  return best;
}

const isTower = (s: { structureType: string }) => s.structureType === STRUCTURE_TOWER;
// Drogi i kontenery rozpadają się z czasem; ściany i bariery mają własną, znacznie większą skalę.
const isDecaying = (s: { structureType: string }) =>
  s.structureType === STRUCTURE_ROAD || s.structureType === STRUCTURE_CONTAINER;

/** Wieże: strzelają do wrogów, a w spokoju naprawiają drogi i kontenery. Zastępują część obrońców i naprawiaczy. */
export function runTowers(): void {
  for (const room of Object.values(Game.rooms)) {
    if (!room.controller || !room.controller.my) continue;

    const towers = room.find(FIND_MY_STRUCTURES, { filter: isTower }) as StructureTower[];
    if (towers.length === 0) continue;

    const hostiles = hostilesIn(room);
    if (hostiles.length > 0) {
      for (const tower of towers) {
        const target = tower.pos.findClosestByRange(hostiles);
        if (target) tower.attack(target);
      }
      continue;
    }

    if (Game.time % REPAIR_INTERVAL !== 0) continue;
    const target = pickRepairTarget(room.find(FIND_STRUCTURES, { filter: isDecaying }));
    if (!target) continue;
    const tower = towers.find(t => (t.store.getUsedCapacity(RESOURCE_ENERGY) ?? 0) >= ENERGY_RESERVE);
    if (tower) tower.repair(target);
  }
}
