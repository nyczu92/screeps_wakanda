import { distanceTransform, floodFill } from "./algorithms";
import { Grid, idx, Point } from "./grid";

/**
 * Wybiera `count` pól pod extensiony wokół spawnu:
 *  - tylko pola z dt >= 2 (wszyscy 8 sąsiadów to podłoga), więc nic nie przywiera do ściany,
 *  - wzór szachownicy (ta sama parzystość x+y co spawn), więc między budynkami zostają przejścia dla creepów,
 *  - nie dalej niż to konieczne: najpierw pola najbliższe spawnowi (odległość z BFS po realnych przejściach),
 *  - z pominięciem `blocked` (istniejące budynki, źródła, kontroler) i pierścienia wokół samego spawnu.
 * Kolejność jest deterministyczna (dystans, potem indeks), więc plan jest stabilny między tickami.
 */
export function planExtensions(grid: Grid, spawn: Point, count: number, blocked: Set<number> = new Set()): Point[] {
  const dist = floodFill(grid, [spawn]);
  const dt = distanceTransform(grid);
  const parity = (spawn.x + spawn.y) % 2;

  const candidates: number[] = [];
  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const i = idx(grid, x, y);
      if (grid.walls[i] || blocked.has(i)) continue;
      if (dist[i] < 2) continue; // -1 (nieosiągalne), spawn i jego pierścień
      if (dt[i] < 2) continue;
      if ((x + y) % 2 !== parity) continue;
      candidates.push(i);
    }
  }

  candidates.sort((a, b) => dist[a] - dist[b] || a - b);
  return candidates.slice(0, count).map(i => ({ x: i % grid.width, y: Math.floor(i / grid.width) }));
}
