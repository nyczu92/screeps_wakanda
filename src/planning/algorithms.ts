import { Grid, idx, inBounds, Point } from "./grid";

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
