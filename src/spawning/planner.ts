import { SpawnQueue } from "./spawnQueue";

export const TARGETS: Record<RoleName, number> = { harvester: 2, upgrader: 1, builder: 1 };
// Harvester pierwszy: bez energii nic innego nie ruszy.
export const PRIORITY: Record<RoleName, number> = { harvester: 0, upgrader: 1, builder: 2 };

/** Dokłada do kolejki brakujące creepy (cel − żywe − już w kolejce). Czysta funkcja względem Game. */
export function planSpawns(queue: SpawnQueue, alive: Record<RoleName, number>): void {
  for (const role of Object.keys(TARGETS) as RoleName[]) {
    const missing = TARGETS[role] - alive[role] - queue.countByRole(role);
    for (let i = 0; i < missing; i++) {
      queue.enqueue({ role, priority: PRIORITY[role] });
    }
  }
}
