export type Neighbors = (room: string) => string[];

/**
 * BFS po grafie pokoi (wierzchołek = pokój, krawędź = wspólne wyjście): mapa pokój -> liczba przejść od startu,
 * do `maxDepth`. Kolejność wstawienia do mapy = kolejność BFS, czyli bliższe pokoje najpierw.
 * Ten sam algorytm co flood fill na siatce, tylko na innym grafie.
 */
export function roomDepths(start: string, neighbors: Neighbors, maxDepth: number): Map<string, number> {
  const depths = new Map<string, number>([[start, 0]]);
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const room = queue[head];
    const depth = depths.get(room) as number;
    if (depth >= maxDepth) continue;
    for (const next of neighbors(room)) {
      if (depths.has(next)) continue;
      depths.set(next, depth + 1);
      queue.push(next);
    }
  }
  return depths;
}

export const SCOUT_DEPTH = 2; // jak daleko od domu zwiadowca sięga
export const SCOUT_MAX_AGE = 3000; // po tylu tickach wiedza o pokoju jest "stara"

/**
 * Pokój bez wiedzy albo ze starą wiedzą (starszą niż `maxAge` ticków), do którego jest NAJBLIŻEJ z miejsca `from`;
 * `undefined`, gdy wszystko w zasięgu domu jest znane. Zasięg wyznacza dom (`maxDepth`), ale kolejność odwiedzin
 * liczymy od aktualnego położenia zwiadowcy: bez tego wracałby przez dom po każdym pokoju (najbliższy sąsiad zamiast
 * listy od domu).
 */
export function nextScoutTarget(
  home: string,
  neighbors: Neighbors,
  intel: Record<string, { t: number } | undefined>,
  now: number,
  maxDepth = SCOUT_DEPTH,
  maxAge = SCOUT_MAX_AGE,
  from = home
): string | undefined {
  const scope = roomDepths(home, neighbors, maxDepth);
  // 2 × maxDepth wystarcza, by z dowolnego pokoju w zasięgu dojrzeć każdy inny
  for (const [room] of roomDepths(from, neighbors, maxDepth * 2)) {
    if (room === home || !scope.has(room)) continue;
    const known = intel[room];
    if (!known || now - known.t > maxAge) return room;
  }
  return undefined;
}
