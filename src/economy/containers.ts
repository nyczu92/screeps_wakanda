import { SourcePoint, sourcePoints } from "cache/sources";
import { containersIn } from "cache/structures";

export const chebyshev = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Kontener obsługujący źródło = taki, który stoi tuż przy nim (odległość ≤ 1). */
export function containerNear<T extends { pos: { x: number; y: number } }>(
  source: { x: number; y: number },
  containers: T[]
): T | undefined {
  return containers.find(c => chebyshev(c.pos, source) <= 1);
}

/** Źródła, przy których stoi już kontener: tylko tam ma sens górnik. */
export function coveredSources(room: Room): SourcePoint[] {
  const containers = containersIn(room);
  return sourcePoints(room).filter(s => containerNear(s, containers));
}
