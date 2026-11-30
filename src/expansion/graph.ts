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

/** Najbliższy pokój bez wiedzy albo ze starą wiedzą (starszą niż `maxAge` ticków); `undefined`, gdy wszystko znane. */
export function nextScoutTarget(
  home: string,
  neighbors: Neighbors,
  intel: Record<string, { t: number } | undefined>,
  now: number,
  maxDepth = 2,
  maxAge = 3000
): string | undefined {
  for (const [room, depth] of roomDepths(home, neighbors, maxDepth)) {
    if (depth === 0) continue;
    const known = intel[room];
    if (!known || now - known.t > maxAge) return room;
  }
  return undefined;
}
