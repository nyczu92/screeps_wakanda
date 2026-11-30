import { SpawnQueue } from "./spawnQueue";

// Stałe cele per pokój. Obrońcy domyślnie 0: ich liczbę podaje zagrożenie (parametr `extra`).
export const TARGETS: Record<RoleName, number> = { harvester: 2, upgrader: 1, builder: 1, defender: 0 };
// Najpierw ekonomia (harvester), potem obrona: bez energii nie ma też obrońców.
export const PRIORITY: Record<RoleName, number> = { harvester: 0, defender: 1, upgrader: 2, builder: 3 };

export const emptyCounts = (): Record<RoleName, number> => ({ harvester: 0, upgrader: 0, builder: 0, defender: 0 });

/**
 * Dokłada do kolejki brakujące creepy (cel − żywe − już w kolejce).
 * `extra` nadpisuje cele dynamicznie, np. { defender: 2 } gdy pokój jest atakowany.
 */
export function planSpawns(
  queue: SpawnQueue,
  alive: Record<RoleName, number>,
  extra: Partial<Record<RoleName, number>> = {}
): void {
  const targets = { ...TARGETS, ...extra };
  for (const role of Object.keys(targets) as RoleName[]) {
    const missing = targets[role] - alive[role] - queue.countByRole(role);
    for (let i = 0; i < missing; i++) {
      queue.enqueue({ role, priority: PRIORITY[role] });
    }
  }
}
