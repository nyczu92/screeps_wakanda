import { cachedPerTick } from "./tickCache";

export interface SourcePoint {
  id: string;
  x: number;
  y: number;
}

// Źródła w pokoju się nie zmieniają, więc cache bez wygasania (do resetu globala).
const roomSources = new Map<string, SourcePoint[]>();

export function sourcePoints(room: Room): SourcePoint[] {
  let points = roomSources.get(room.name);
  if (!points) {
    points = room.find(FIND_SOURCES).map(s => ({ id: s.id, x: s.pos.x, y: s.pos.y }));
    roomSources.set(room.name, points);
  }
  return points;
}

export function sourceIds(room: Room): string[] {
  return sourcePoints(room).map(s => s.id);
}

/** Czysta funkcja: źródło z najmniejszą liczbą przypisanych creepów (przy remisie pierwsze z listy). */
export function pickLeastLoaded(ids: string[], counts: Record<string, number>): string | undefined {
  let best: string | undefined;
  for (const id of ids) {
    if (best === undefined || (counts[id] ?? 0) < (counts[best] ?? 0)) best = id;
  }
  return best;
}

/** Ilu creepów ma przypisane które źródło; opcjonalnie tylko wśród jednej roli (np. górników). */
function assignmentCounts(onlyRole?: RoleName): Record<string, number> {
  return cachedPerTick(`sourceCounts:${onlyRole ?? "all"}`, () => {
    const counts: Record<string, number> = {};
    for (const name in Game.creeps) {
      const memory = Game.creeps[name].memory;
      if (onlyRole && memory.role !== onlyRole) continue;
      if (memory.sourceId) counts[memory.sourceId] = (counts[memory.sourceId] ?? 0) + 1;
    }
    return counts;
  });
}

/**
 * Źródło przypisane creepowi na stałe (w creep.memory.sourceId). Zamiast liczyć
 * findClosestByPath co tick (pathfinding = najdroższa operacja), wybieramy raz,
 * a przy okazji równo rozkładamy creepy po źródłach.
 * `candidates` zawęża wybór (np. do źródeł z kontenerem), `countRole` liczy obciążenie tylko w obrębie roli.
 */
export function assignedSource(creep: Creep, candidates?: string[], countRole?: RoleName): Source | null {
  const current = creep.memory.sourceId;
  if (current) {
    const source = Game.getObjectById(current as Id<Source>);
    if (source) return source;
  }

  const counts = assignmentCounts(countRole);
  const id = pickLeastLoaded(candidates ?? sourceIds(creep.room), counts);
  if (!id) return null;
  creep.memory.sourceId = id;
  counts[id] = (counts[id] ?? 0) + 1;
  return Game.getObjectById(id as Id<Source>);
}
