const cache = new Map<string, string[]>();

/**
 * Sąsiednie pokoje przez wyjścia, bez stref zamkniętych (np. nowicjackich/odrodzeniowych).
 * Układ mapy jest stały, więc wynik trzymamy w globalu bez wygasania.
 */
export function neighborsOf(room: string): string[] {
  let result = cache.get(room);
  if (!result) {
    const exits = Game.map.describeExits(room);
    result = exits ? Object.values(exits).filter(r => Game.map.getRoomStatus(r).status === "normal") : [];
    cache.set(room, result);
  }
  return result;
}
