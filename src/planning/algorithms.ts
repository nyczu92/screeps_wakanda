import { PriorityQueue } from "ds/PriorityQueue";
import { Grid, idx, inBounds, Point } from "./grid";

export const SWAMP_COST = 5; // przejście przez bagno kosztuje creepa ok. 5× więcej niż po równinie
export const UNREACHED = 1 << 30;

export interface PathMap {
  dist: Int32Array;
  parent: Int32Array;
}

/**
 * Dijkstra z jednego startu na siatce z wagami (równina 1, bagno 5, ruch w 8 kierunkach).
 * To uogólnienie BFS: zamiast zwykłej kolejki używa kolejki priorytetowej (kopiec z Poziomu 2),
 * która zawsze wyjmuje pole o najmniejszym dotychczasowym koszcie. O((V + E) log V).
 * "Leniwe usuwanie": zamiast zmniejszać klucz w kopcu, wkładamy nowy wpis, a stare pomijamy przy wyjęciu.
 */
export function dijkstra(grid: Grid, start: Point, blocked?: Set<number>): PathMap {
  const size = grid.width * grid.height;
  const dist = new Int32Array(size).fill(UNREACHED);
  const parent = new Int32Array(size).fill(-1);
  if (!inBounds(grid, start.x, start.y)) return { dist, parent };

  const startIdx = idx(grid, start.x, start.y);
  if (grid.walls[startIdx]) return { dist, parent };

  const heap = new PriorityQueue<{ i: number; d: number }>((a, b) => a.d - b.d);
  dist[startIdx] = 0;
  heap.push({ i: startIdx, d: 0 });

  while (heap.size > 0) {
    const { i, d } = heap.pop() as { i: number; d: number };
    if (d > dist[i]) continue; // nieaktualny wpis
    const x = i % grid.width;
    const y = (i - x) / grid.width;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (!inBounds(grid, nx, ny)) continue;
        const ni = idx(grid, nx, ny);
        if (grid.walls[ni] || blocked?.has(ni)) continue;
        const nd = d + (grid.swamps?.[ni] ? SWAMP_COST : 1);
        if (nd < dist[ni]) {
          dist[ni] = nd;
          parent[ni] = i;
          heap.push({ i: ni, d: nd });
        }
      }
    }
  }
  return { dist, parent };
}

/** Odtwarza najtańszą ścieżkę od startu do `goal` (z obydwoma końcami); pusta, gdy cel nieosiągalny. */
export function pathTo(grid: Grid, map: PathMap, goal: Point): Point[] {
  if (!inBounds(grid, goal.x, goal.y)) return [];
  let i = idx(grid, goal.x, goal.y);
  if (map.dist[i] >= UNREACHED) return [];
  const path: Point[] = [];
  while (i !== -1) {
    const x = i % grid.width;
    path.push({ x, y: (i - x) / grid.width });
    i = map.parent[i];
  }
  return path.reverse();
}

/** Ścieżka do najtańszego pola sąsiadującego z celem (cel to np. źródło lub kontroler: nie da się na nim stanąć). */
export function pathToAdjacent(grid: Grid, map: PathMap, target: Point): Point[] {
  let best = -1;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const nx = target.x + dx;
      const ny = target.y + dy;
      if (!inBounds(grid, nx, ny)) continue;
      const ni = idx(grid, nx, ny);
      if (map.dist[ni] >= UNREACHED) continue;
      if (best === -1 || map.dist[ni] < map.dist[best] || (map.dist[ni] === map.dist[best] && ni < best)) best = ni;
    }
  }
  if (best === -1) return [];
  const x = best % grid.width;
  return pathTo(grid, map, { x, y: (best - x) / grid.width });
}

/**
 * Pola, na których warto położyć drogi: najtańsze trasy ze spawnu do każdego celu (źródła, kontroler).
 * Same cele są zablokowane (nie przechodzimy "przez" źródło), a bagien pomijamy, bo droga na bagnie
 * kosztuje 5× więcej do zbudowania. Kolejność zbioru = kolejność celów, od spawnu na zewnątrz.
 */
export function planRoadTiles(grid: Grid, spawn: Point, targets: Point[]): Set<number> {
  const blocked = new Set<number>();
  for (const t of targets) if (inBounds(grid, t.x, t.y)) blocked.add(idx(grid, t.x, t.y));

  const map = dijkstra(grid, spawn, blocked);
  const spawnIdx = inBounds(grid, spawn.x, spawn.y) ? idx(grid, spawn.x, spawn.y) : -1;
  const tiles = new Set<number>();
  for (const target of targets) {
    for (const p of pathToAdjacent(grid, map, target)) {
      const i = idx(grid, p.x, p.y);
      if (i === spawnIdx || grid.swamps?.[i]) continue;
      tiles.add(i);
    }
  }
  return tiles;
}

/**
 * BFS (flood fill) z wielu źródeł naraz. Zwraca liczbę kroków od najbliższego startu,
 * -1 dla pól nieosiągalnych. Ruch w 8 kierunkach, bo creepy chodzą też po przekątnej.
 * Złożoność O(liczba pól): każde pole trafia do kolejki najwyżej raz.
 * Kolejka to tablica z wskaźnikiem `head` (Array.shift jest O(n)).
 */
export function floodFill(grid: Grid, starts: Point[], blocked?: Set<number>): Int16Array {
  const size = grid.width * grid.height;
  const dist = new Int16Array(size).fill(-1);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;

  for (const { x, y } of starts) {
    if (!inBounds(grid, x, y)) continue;
    const i = idx(grid, x, y);
    if (grid.walls[i] || blocked?.has(i) || dist[i] !== -1) continue;
    dist[i] = 0;
    queue[tail++] = i;
  }

  while (head < tail) {
    const i = queue[head++];
    const x = i % grid.width;
    const y = (i - x) / grid.width;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (!inBounds(grid, nx, ny)) continue;
        const ni = idx(grid, nx, ny);
        if (grid.walls[ni] || dist[ni] !== -1 || blocked?.has(ni)) continue;
        dist[ni] = dist[i] + 1;
        queue[tail++] = ni;
      }
    }
  }
  return dist;
}

/**
 * Transformata odległościowa: dla każdego pola odległość (Chebysheva, czyli w ruchach
 * jak króla szachowego) do najbliższej ściany; ściana = 0, poza mapą liczy się jak ściana.
 * Duża wartość = dużo otwartej przestrzeni wokół pola. Dwa przebiegi (w przód i w tył)
 * wystarczą, więc to O(liczba pól), bez szukania najbliższej ściany dla każdego pola osobno.
 */
export function distanceTransform(grid: Grid): Int16Array {
  const { width: w, height: h, walls } = grid;
  const inf = w + h;
  const d = new Int16Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = walls[i] ? 0 : inf;

  const get = (x: number, y: number): number => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (walls[i]) continue;
      d[i] = Math.min(d[i], get(x - 1, y - 1) + 1, get(x, y - 1) + 1, get(x + 1, y - 1) + 1, get(x - 1, y) + 1);
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (walls[i]) continue;
      d[i] = Math.min(d[i], get(x + 1, y + 1) + 1, get(x, y + 1) + 1, get(x - 1, y + 1) + 1, get(x + 1, y) + 1);
    }
  }
  return d;
}

/** Zbiór indeksów pól w promieniu `radius` (Chebyshev) od podanych punktów: miejsca, których nie wolno zabudować. */
export function reserveAround(grid: Grid, points: Point[], radius: number): Set<number> {
  const reserved = new Set<number>();
  for (const { x, y } of points) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (inBounds(grid, x + dx, y + dy)) reserved.add(idx(grid, x + dx, y + dy));
      }
    }
  }
  return reserved;
}
