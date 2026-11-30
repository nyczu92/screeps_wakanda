import { cachedPerTick } from "./tickCache";

// Źródła w pokoju się nie zmieniają, więc cache bez wygasania (do resetu globala).
const roomSources = new Map<string, string[]>();

export function sourceIds(room: Room): string[] {
  let ids = roomSources.get(room.name);
  if (!ids) {
    ids = room.find(FIND_SOURCES).map(s => s.id);
    roomSources.set(room.name, ids);
  }
  return ids;
}

/** Czysta funkcja: źródło z najmniejszą liczbą przypisanych creepów (przy remisie pierwsze z listy). */
export function pickLeastLoaded(ids: string[], counts: Record<string, number>): string | undefined {
  let best: string | undefined;
  for (const id of ids) {
    if (best === undefined || (counts[id] ?? 0) < (counts[best] ?? 0)) best = id;
  }
  return best;
}

function assignmentCounts(): Record<string, number> {
  return cachedPerTick("sourceCounts", () => {
    const counts: Record<string, number> = {};
    for (const name in Game.creeps) {
      const id = Game.creeps[name].memory.sourceId;
      if (id) counts[id] = (counts[id] ?? 0) + 1;
    }
    return counts;
  });
}

/**
 * Źródło przypisane creepowi na stałe (w creep.memory.sourceId). Zamiast liczyć
 * findClosestByPath co tick (pathfinding = najdroższa operacja), wybieramy raz,
 * a przy okazji równo rozkładamy creepy po źródłach.
 */
export function assignedSource(creep: Creep): Source | null {
  const current = creep.memory.sourceId;
  if (current) {
    const source = Game.getObjectById(current as Id<Source>);
    if (source) return source;
  }

  const counts = assignmentCounts();
  const id = pickLeastLoaded(sourceIds(creep.room), counts);
  if (!id) return null;
  creep.memory.sourceId = id;
  counts[id] = (counts[id] ?? 0) + 1;
  return Game.getObjectById(id as Id<Source>);
}
