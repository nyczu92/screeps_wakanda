import { bodyCost, buildBody } from "./body";
import { planSpawns } from "./planner";
import { SpawnQueue } from "./spawnQueue";

const spawnQueue = new SpawnQueue();

function countAlive(): Record<RoleName, number> {
  const alive: Record<RoleName, number> = { harvester: 0, upgrader: 0, builder: 0 };
  for (const name in Game.creeps) {
    const role = Game.creeps[name].memory.role;
    if (role in alive) alive[role]++;
  }
  return alive;
}

export function runSpawning(): void {
  const alive = countAlive();
  planSpawns(spawnQueue, alive);

  const spawn = Object.values(Game.spawns).find(s => !s.spawning);
  const request = spawnQueue.peek();
  if (!spawn || !request) return;

  // Bez harvesterów budujemy z tego, co jest teraz (awaria); normalnie czekamy na pełne extensiony.
  const room = spawn.room;
  const budget = alive.harvester === 0 ? room.energyAvailable : room.energyCapacityAvailable;
  const body = buildBody(budget);
  // Czekamy zamiast pomijać żądanie: inaczej tańsze role głodziłyby ważniejsze.
  if (body.length === 0 || bodyCost(body) > room.energyAvailable) return;

  const result = spawn.spawnCreep(body, `${request.role}-${Game.time}`, { memory: { role: request.role } });
  if (result === OK) spawnQueue.dequeue();
}
