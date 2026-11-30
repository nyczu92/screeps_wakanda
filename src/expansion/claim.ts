import { CLAIMER_COST } from "spawning/body";

export interface Candidate {
  room: string;
  /** Liczba przejść między pokojami od pokoju-matki. */
  depth: number;
  intel: RoomIntel;
}

/**
 * Wybór pokoju do przejęcia. Kandydat musi mieć kontroler bez właściciela i bez rezerwacji oraz co najmniej
 * jedno źródło. Ocena: więcej źródeł dobrze, większa odległość źle (dłuższa droga, trudniejsza obrona).
 * Remis rozstrzyga nazwa pokoju, więc wynik jest deterministyczny.
 */
export function pickClaimTarget(candidates: Candidate[], exclude: Set<string>): string | undefined {
  let best: string | undefined;
  let bestScore = -Infinity;
  for (const { room, depth, intel } of candidates) {
    if (exclude.has(room)) continue;
    if (!intel.hasController || intel.owner || intel.reservedBy || intel.sources < 1) continue;
    const score = intel.sources * 10 - depth * 3;
    if (score > bestScore || (score === bestScore && best !== undefined && room < best)) {
      best = room;
      bestScore = score;
    }
  }
  return best;
}

export interface MotherState {
  /** Czy to pokój, który prowadzi bieżące przejęcie. */
  isMother: boolean;
  capacity: number;
  targetOwned: boolean;
  targetHasSpawn: boolean;
}

/**
 * Zapotrzebowanie na creepy ekspansji (czysta funkcja):
 *  - pokój jeszcze nie nasz: 1 claimer (o ile stać nas na CLAIM, czyli pojemność ≥ 650),
 *  - pokój nasz, ale bez spawnu: 2 pionierzy, którzy go zbudują,
 *  - spawn stoi: koniec, nowy pokój radzi sobie sam.
 */
export function expansionDemandFor(state: MotherState): Partial<Record<RoleName, number>> {
  if (!state.isMother) return {};
  if (!state.targetOwned) return state.capacity >= CLAIMER_COST ? { claimer: 1 } : {};
  return state.targetHasSpawn ? {} : { pioneer: 2 };
}
