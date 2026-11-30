// Prosty spawner na Poziom 1: stałe liczby per rola. Poziom 2 zastąpi to kolejką priorytetową.
const TARGETS: Record<RoleName, number> = { harvester: 2, upgrader: 1, builder: 1 };

export function runSpawner(): void {
  const spawn = Object.values(Game.spawns)[0];
  if (!spawn || spawn.spawning) return;

  const counts: Record<string, number> = {};
  for (const name in Game.creeps) {
    const role = Game.creeps[name].memory.role;
    counts[role] = (counts[role] ?? 0) + 1;
  }

  for (const role of Object.keys(TARGETS) as RoleName[]) {
    if ((counts[role] ?? 0) < TARGETS[role]) {
      spawn.spawnCreep([WORK, CARRY, MOVE], `${role}-${Game.time}`, { memory: { role } });
      return;
    }
  }
}
