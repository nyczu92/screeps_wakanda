import { sourcePoints } from "cache/sources";
import { planRoadTiles, reserveAround } from "./algorithms";
import { Grid, gridFromTerrain, Point } from "./grid";
import { planSpawnSite } from "./layout";
import { Placement, planStructures, StructurePoint } from "./structures";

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

// Trasy dróg zależą tylko od terenu i położenia spawnu, źródeł i kontrolera, więc liczymy je raz.
const roads = new Map<string, Set<number>>();

function roadsFor(room: Room, grid: Grid, spawn: Point, targets: Point[]): Set<number> {
  const key = `${room.name}:${spawn.x},${spawn.y}`;
  let tiles = roads.get(key);
  if (!tiles) {
    tiles = planRoadTiles(grid, spawn, targets);
    roads.set(key, tiles);
  }
  return tiles;
}

/** Nowo przejęty pokój nie ma spawnu: zakładamy plac budowy w najlepszym miejscu (pionierzy go zbudują). */
function planFirstSpawn(room: Room, controller: StructureController, sites: ConstructionSite[]): void {
  if (sites.some(s => s.structureType === STRUCTURE_SPAWN)) return; // już zaplanowany

  const grid = gridFor(room);
  const sources = sourcePoints(room);
  const blocked = reserveAround(
    grid,
    [...room.find(FIND_STRUCTURES).map(s => s.pos), ...sites.map(s => s.pos)],
    0
  );
  // wokół źródeł i kontrolera zostaje wolne miejsce na creepy
  reserveAround(grid, [...sources, controller.pos], 1).forEach(i => blocked.add(i));

  const spot = planSpawnSite(grid, [...sources, controller.pos], blocked);
  if (spot) room.createConstructionSite(spot.x, spot.y, STRUCTURE_SPAWN);
}

/** Zbiera stan pokoju i woła czystą funkcję `planStructures` (bez zakładania czegokolwiek). */
function planFor(
  room: Room,
  controller: StructureController,
  spawn: StructureSpawn,
  sites: ConstructionSite[]
): Placement[] {
  const structures: StructurePoint[] = [
    ...room.find(FIND_STRUCTURES).map(s => ({ x: s.pos.x, y: s.pos.y, type: s.structureType as string })),
    ...sites.map(s => ({ x: s.pos.x, y: s.pos.y, type: s.structureType as string }))
  ];

  const grid = gridFor(room);
  const sources = sourcePoints(room);
  return planStructures({
    grid,
    spawn: spawn.pos,
    controller: controller.pos,
    level: controller.level,
    sources,
    structures,
    roadTiles: roadsFor(room, grid, spawn.pos, [...sources, controller.pos])
  });
}

/**
 * Komenda do konsoli gry: `plan()`. Pokazuje, co planer zrobiłby TERAZ w każdym własnym pokoju
 * (poziom kontrolera, zajęte place, lista budów), bez czekania na interwał i bez zakładania placów.
 */
export function describePlan(): string {
  const lines: string[] = [];
  for (const room of Object.values(Game.rooms)) {
    const controller = room.controller;
    if (!controller || !controller.my) continue;
    const spawn = room.find(FIND_MY_SPAWNS)[0];
    if (!spawn) {
      lines.push(`${room.name}: brak spawnu`);
      continue;
    }
    const sites = room.find(FIND_MY_CONSTRUCTION_SITES);
    const plan = planFor(room, controller, spawn, sites);
    const list = plan.map(p => `${p.type}@${p.x},${p.y}`).join(" ") || "(pusty)";
    lines.push(`${room.name} RCL${controller.level}: place ${sites.length}/${MAX_ACTIVE_SITES}, plan: ${list}`);
  }
  return lines.join("\n") || "brak własnych pokoi";
}

/** Adapter Game -> plan: zbiera stan pokoju, woła czystą funkcję `planStructures` i zakłada place budowy. */
export function planBase(): void {
  if (Game.time % PLAN_INTERVAL !== 0) return;

  for (const room of Object.values(Game.rooms)) {
    const controller = room.controller;
    if (!controller || !controller.my) continue;

    const spawn = room.find(FIND_MY_SPAWNS)[0];
    const sites = room.find(FIND_MY_CONSTRUCTION_SITES);
    if (!spawn) {
      planFirstSpawn(room, controller, sites);
      continue;
    }

    // Kontenery nie liczą się do limitu placów: ekonomia nie może czekać, aż skończą się wcześniej założone extensiony
    // (inaczej stary plan blokowałby nowszy, ważniejszy). Reszta mieści się w limicie.
    let budget = MAX_ACTIVE_SITES - sites.length;

    const placements = planFor(room, controller, spawn, sites);
    for (const { x, y, type } of placements) {
      if (type !== "container") {
        if (budget <= 0) continue;
        budget--;
      }
      const result = room.createConstructionSite(x, y, type as BuildableStructureConstant);
      // błąd zdarza się rzadko (co 50 ticków), więc log nie zaśmieca konsoli, a pozwala zrozumieć, czemu nic nie powstaje
      if (result !== OK) console.log(`[planBase] ${room.name}: ${type} at ${x},${y} failed with code ${result}`);
    }
  }
}
