import { reserveAround } from "./algorithms";
import { Grid, idx, Point } from "./grid";
import { planContainerSpot, planExtensions } from "./layout";

export type PlannedType = "container" | "extension" | "tower" | "road";

export interface Placement extends Point {
  type: PlannedType;
}

/** Istniejąca budowla lub plac budowy (dowolnego typu), w postaci niezależnej od API gry. */
export interface StructurePoint extends Point {
  type: string;
}

// Limity wg poziomu kontrolera (indeks = RCL). Stałe z gry trzymamy lokalnie, żeby plan dało się liczyć bez gry.
export const EXTENSION_LIMIT = [0, 0, 5, 10, 20, 30, 40, 50, 60];
export const TOWER_LIMIT = [0, 0, 0, 1, 1, 2, 2, 3, 6];
export const MAX_CONTAINERS = 5;
export const ROAD_MIN_LEVEL = 3;

export interface BaseContext {
  grid: Grid;
  spawn: Point;
  controller: Point;
  level: number;
  sources: Point[];
  structures: StructurePoint[];
  /** Pola tras (z `planRoadTiles`): rezerwujemy je od początku, żeby extensiony nie zablokowały przyszłych dróg. */
  roadTiles?: Set<number>;
}

const cheb = (a: Point, b: Point) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/**
 * Czysta funkcja: stan pokoju -> lista budów w kolejności ważności (bez limitu placów, tnie wołający).
 * Kolejność: kontenery przy źródłach (ekonomia), wieża (obrona i naprawy), extensiony, na końcu drogi.
 */
export function planStructures(ctx: BaseContext): Placement[] {
  const { grid, spawn, controller, level, sources, structures } = ctx;
  const roadTiles = ctx.roadTiles ?? new Set<number>();
  const out: Placement[] = [];
  const count = (type: string) => structures.filter(s => s.type === type).length;

  const occupied = reserveAround(grid, structures, 0);
  const blocked = new Set(occupied);
  // źródła i kontroler: pola wokół zostają wolne, bo creepy muszą tam stać
  reserveAround(grid, [...sources, controller], 1).forEach(i => blocked.add(i));
  roadTiles.forEach(i => blocked.add(i));

  const place = (p: Point, type: PlannedType) => {
    out.push({ x: p.x, y: p.y, type });
    blocked.add(idx(grid, p.x, p.y));
    occupied.add(idx(grid, p.x, p.y));
  };

  if (level >= 2) {
    const containers = structures.filter(s => s.type === "container");
    let have = containers.length;
    for (const source of sources) {
      if (have >= MAX_CONTAINERS) break;
      if (containers.some(c => cheb(c, source) <= 1)) continue; // źródło już obsłużone
      const spot = planContainerSpot(grid, source, spawn, occupied);
      if (spot) {
        place(spot, "container");
        have++;
      }
    }
  }

  // wieża przed extensionami: zajmuje najlepsze pole przy spawnie, bo stamtąd najlepiej osłania bazę
  const missingTowers = (TOWER_LIMIT[level] ?? 0) - count("tower");
  if (missingTowers > 0) {
    for (const p of planExtensions(grid, spawn, missingTowers, blocked)) place(p, "tower");
  }

  const missing = (EXTENSION_LIMIT[level] ?? 0) - count("extension");
  if (missing > 0) {
    for (const p of planExtensions(grid, spawn, missing, blocked)) place(p, "extension");
  }

  if (level >= ROAD_MIN_LEVEL) {
    for (const i of roadTiles) {
      if (occupied.has(i)) continue; // coś już tu stoi (w tym istniejąca droga)
      out.push({ x: i % grid.width, y: Math.floor(i / grid.width), type: "road" });
    }
  }

  return out;
}
