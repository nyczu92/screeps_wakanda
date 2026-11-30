import { distanceTransform, floodFill } from "./algorithms";
import { Grid, idx, Point } from "./grid";

/**
 * Miejsce na pierwszy spawn w nowo przejętym pokoju: przestronne (duża transformata odległościowa, żeby było
 * gdzie dobudować extensiony) i jak najbliżej wszystkich "kotwic" (źródeł i kontrolera), czyli minimalna
 * suma odległości z BFS. Remis: mniejszy indeks. Zwraca undefined, gdy w pokoju nie ma sensownego miejsca.
 */
export function planSpawnSite(grid: Grid, anchors: Point[], blocked: Set<number> = new Set()): Point | undefined {
  const dt = distanceTransform(grid);
  // kotwica może być nieprzechodnia (źródło), więc startujemy z niej i jej sąsiadów naraz
  const fromAnchor = anchors.map(a => {
    const starts: Point[] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) starts.push({ x: a.x + dx, y: a.y + dy });
    return floodFill(grid, starts);
  });

  const pick = (minRoom: number): number => {
    let best = -1;
    let bestScore = Infinity;
    for (let i = 0; i < grid.walls.length; i++) {
      if (grid.walls[i] || blocked.has(i) || dt[i] < minRoom) continue;
      let score = 0;
      let reachable = true;
      for (const dist of fromAnchor) {
        if (dist[i] < 0) {
          reachable = false;
          break;
        }
        score += dist[i];
      }
      if (reachable && score < bestScore) {
        best = i;
        bestScore = score;
      }
    }
    return best;
  };

  const best = pick(3) !== -1 ? pick(3) : pick(2); // najpierw przestronne, w ostateczności ciasne
  return best === -1 ? undefined : { x: best % grid.width, y: Math.floor(best / grid.width) };
}

/**
 * Miejsce na kontener przy źródle: wolne pole stykające się ze źródłem, najbliższe spawnowi
 * (po realnych przejściach, BFS), bo tamtędy nosiciele będą jeździć najczęściej. Remis: mniejszy indeks.
 */
export function planContainerSpot(grid: Grid, source: Point, spawn: Point, blocked: Set<number> = new Set()): Point | undefined {
  const dist = floodFill(grid, [spawn]);
  let best = -1;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const x = source.x + dx;
      const y = source.y + dy;
      if (x < 0 || y < 0 || x >= grid.width || y >= grid.height) continue;
      const i = idx(grid, x, y);
      if (grid.walls[i] || blocked.has(i) || dist[i] < 0) continue;
      if (best === -1 || dist[i] < dist[best] || (dist[i] === dist[best] && i < best)) best = i;
    }
  }
  return best === -1 ? undefined : { x: best % grid.width, y: Math.floor(best / grid.width) };
}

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
