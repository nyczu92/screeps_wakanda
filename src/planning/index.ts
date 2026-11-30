import { reserveAround } from "./algorithms";
import { Grid, gridFromTerrain, Point } from "./grid";
import { planExtensions } from "./layout";

// Limit extensionów wg poziomu kontrolera (indeks = RCL). Stała z gry, ale trzymamy ją lokalnie,
// żeby plan dało się liczyć i testować bez gry.
const EXTENSION_LIMIT = [0, 0, 5, 10, 20, 30, 40, 50, 60];
// Tylu placów budowy naraz: builderzy kończą jedno zlecenie zamiast rozpraszać się na wiele.
const MAX_ACTIVE_SITES = 5;
const PLAN_INTERVAL = 50;

// Teren pokoju jest stały, więc siatkę liczymy raz na pokój (do resetu globala).
const grids = new Map<string, Grid>();

function gridFor(room: Room): Grid {
  let grid = grids.get(room.name);
  if (!grid) {
    grid = gridFromTerrain(room.getTerrain());
    grids.set(room.name, grid);
  }
  return grid;
}

const isExtension = (s: { structureType: string }) => s.structureType === STRUCTURE_EXTENSION;

/** Dokłada place budowy pod extensiony zgodnie z planem. Tworzy je tylko tyle, ile pozwala poziom kontrolera. */
export function planBase(): void {
  if (Game.time % PLAN_INTERVAL !== 0) return;

  for (const room of Object.values(Game.rooms)) {
    const controller = room.controller;
    if (!controller || !controller.my) continue;

    const spawn = room.find(FIND_MY_SPAWNS)[0];
    if (!spawn) continue;

    const allowed = EXTENSION_LIMIT[controller.level] ?? 0;
    const built = room.find(FIND_MY_STRUCTURES, { filter: isExtension }).length;
    const sites = room.find(FIND_MY_CONSTRUCTION_SITES);
    const planned = sites.filter(isExtension).length;
    const missing = Math.min(allowed - built - planned, MAX_ACTIVE_SITES - sites.length);
    if (missing <= 0) continue;

    const grid = gridFor(room);
    const occupied: Point[] = [
      ...room.find(FIND_STRUCTURES).map(s => s.pos),
      ...sites.map(s => s.pos)
    ];
    const blocked = reserveAround(grid, occupied, 0);
    // źródła i kontroler: zostaw wolne pola wokół, bo creepy muszą tam stać
    const keepFree = reserveAround(grid, [...room.find(FIND_SOURCES).map(s => s.pos), controller.pos], 1);
    keepFree.forEach(i => blocked.add(i));

    for (const { x, y } of planExtensions(grid, spawn.pos, missing, blocked)) {
      room.createConstructionSite(x, y, STRUCTURE_EXTENSION);
    }
  }
}
