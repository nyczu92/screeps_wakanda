import { sourcePoints } from "cache/sources";
import { Grid, gridFromTerrain } from "./grid";
import { planStructures, StructurePoint } from "./structures";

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

/** Adapter Game -> plan: zbiera stan pokoju, woła czystą funkcję `planStructures` i zakłada place budowy. */
export function planBase(): void {
  if (Game.time % PLAN_INTERVAL !== 0) return;

  for (const room of Object.values(Game.rooms)) {
    const controller = room.controller;
    if (!controller || !controller.my) continue;

    const spawn = room.find(FIND_MY_SPAWNS)[0];
    if (!spawn) continue;

    const sites = room.find(FIND_MY_CONSTRUCTION_SITES);
    const budget = MAX_ACTIVE_SITES - sites.length;
    if (budget <= 0) continue;

    const structures: StructurePoint[] = [
      ...room.find(FIND_STRUCTURES).map(s => ({ x: s.pos.x, y: s.pos.y, type: s.structureType as string })),
      ...sites.map(s => ({ x: s.pos.x, y: s.pos.y, type: s.structureType as string }))
    ];

    const placements = planStructures({
      grid: gridFor(room),
      spawn: spawn.pos,
      controller: controller.pos,
      level: controller.level,
      sources: sourcePoints(room),
      structures
    });

    for (const { x, y, type } of placements.slice(0, budget)) {
      room.createConstructionSite(x, y, type as BuildableStructureConstant);
    }
  }
}
