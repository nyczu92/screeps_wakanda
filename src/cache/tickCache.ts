let cachedTick = -1;
const store = new Map<string, unknown>();

/**
 * Memoizacja na czas jednego ticka: pierwsze wywołanie liczy, kolejne w tym samym ticku
 * oddają wynik. Nowy tick czyści wszystko, więc nie ma ryzyka nieaktualnych danych.
 */
export function cachedPerTick<T>(key: string, compute: () => T): T {
  if (Game.time !== cachedTick) {
    store.clear();
    cachedTick = Game.time;
  }
  if (store.has(key)) return store.get(key) as T;
  const value = compute();
  store.set(key, value);
  return value;
}
