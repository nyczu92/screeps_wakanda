import { SourcePoint, sourcePoints } from "cache/sources";
import { containersIn } from "cache/structures";

export const chebyshev = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Kontener obsługujący źródło = taki, który stoi tuż przy nim (odległość ≤ 1). */
export function containerNear<T extends { pos: { x: number; y: number } }>(
  source: { x: number; y: number },
  containers: T[]
): T | undefined {
  return containers.find(c => chebyshev(c.pos, source) <= 1);
}

type Stocked = { store: { getUsedCapacity(r?: ResourceConstant): number | null } };

const energyOf = (c: Stocked): number => c.store.getUsedCapacity(RESOURCE_ENERGY) ?? 0;

/** Kontener z największym zapasem energii (czysta decyzja: łatwa do testu); undefined, gdy wszystkie puste. */
export function fullestContainer<T extends Stocked>(containers: T[]): T | undefined {
  let best: T | undefined;
  let bestEnergy = 0;
  for (const c of containers) {
    const energy = energyOf(c);
    if (energy > bestEnergy) {
      best = c;
      bestEnergy = energy;
    }
  }
  return best;
}

/** Suma energii we wszystkich podanych kontenerach. */
export function totalEnergy(containers: Stocked[]): number {
  return containers.reduce((sum, c) => sum + energyOf(c), 0);
}

/** Źródła, przy których stoi już kontener: tylko tam ma sens górnik. */
export function coveredSources(room: Room): SourcePoint[] {
  const containers = containersIn(room);
  return sourcePoints(room).filter(s => containerNear(s, containers));
}
