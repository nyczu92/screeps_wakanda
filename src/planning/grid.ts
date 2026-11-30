export interface Point {
  x: number;
  y: number;
}

/**
 * Siatka pokoju: płaskie tablice (indeks = y * width + x). `walls`: 1 = ściana.
 * `swamps` (opcjonalne): 1 = bagno, droższe w przejściu niż równina.
 * Czysta struktura danych, bez zależności od gry.
 */
export interface Grid {
  width: number;
  height: number;
  walls: Uint8Array;
  swamps?: Uint8Array;
}

export const ROOM_SIZE = 50;

export const idx = (grid: Grid, x: number, y: number): number => y * grid.width + x;

export const inBounds = (grid: Grid, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < grid.width && y < grid.height;

/** Siatka z rysunku ASCII ("#" = ściana, "~" = bagno, reszta = równina). Wygodne w testach i do dokumentowania przypadków. */
export function parseGrid(rows: string[]): Grid {
  const height = rows.length;
  const width = rows[0].length;
  const walls = new Uint8Array(width * height);
  const swamps = new Uint8Array(width * height);
  rows.forEach((row, y) => {
    for (let x = 0; x < width; x++) {
      if (row[x] === "#") walls[y * width + x] = 1;
      else if (row[x] === "~") swamps[y * width + x] = 1;
    }
  });
  return { width, height, walls, swamps };
}

/** Siatka z terenu pokoju (Room.Terrain). Teren jest stały, więc wywołujemy to raz na pokój. */
export function gridFromTerrain(terrain: { get(x: number, y: number): number }, size = ROOM_SIZE): Grid {
  const walls = new Uint8Array(size * size);
  const swamps = new Uint8Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const t = terrain.get(x, y);
      if (t & TERRAIN_MASK_WALL) walls[y * size + x] = 1;
      else if (t & TERRAIN_MASK_SWAMP) swamps[y * size + x] = 1;
    }
  }
  return { width: size, height: size, walls, swamps };
}
