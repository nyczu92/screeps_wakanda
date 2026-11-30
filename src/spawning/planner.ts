import { SpawnQueue } from "./spawnQueue";

// Stałe cele per pokój. Reszta jest dynamiczna i podawana przez `extra` (obrona, ekonomia, ekspansja).
export const TARGETS: Record<RoleName, number> = {
  harvester: 2,
  upgrader: 1,
  builder: 1,
  defender: 0,
  miner: 0,
  hauler: 0,
  scout: 0,
  claimer: 0,
  pioneer: 0
};

// Najpierw ekonomia (harvester, górnik, nosiciel), potem obrona, na końcu rozwój.
export const PRIORITY: Record<RoleName, number> = {
  harvester: 0,
  miner: 1,
  hauler: 2,
  defender: 3,
  upgrader: 4,
  builder: 5,
  // ekspansja na końcu: nie odbiera energii ekonomii i obronie
  scout: 6,
  claimer: 7,
  pioneer: 8
};

export const ROLES = Object.keys(TARGETS) as RoleName[];

export const emptyCounts = (): Record<RoleName, number> =>
  ROLES.reduce((acc, role) => ({ ...acc, [role]: 0 }), {} as Record<RoleName, number>);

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
  for (const role of ROLES) {
    const missing = targets[role] - alive[role] - queue.countByRole(role);
    for (let i = 0; i < missing; i++) {
      queue.enqueue({ role, priority: PRIORITY[role] });
    }
  }
}
