import { economyDemand } from "economy/demand";
import { defendersWanted } from "eventing/defense";
import { expansionDemand } from "expansion";
import { bodyCost, bodyFor } from "./body";
import { emptyCounts, planSpawns } from "./planner";
import { SpawnQueue } from "./spawnQueue";

const TRAVELLERS: RoleName[] = ["claimer", "pioneer"];

// Osobna kolejka na pokój: prośby jednego pokoju nie blokują spawnu w drugim.
const queues = new Map<string, SpawnQueue>();

function queueFor(room: string): SpawnQueue {
  let queue = queues.get(room);
  if (!queue) {
    queue = new SpawnQueue();
    queues.set(room, queue);
  }
  return queue;
}

function countAliveByRoom(): Map<string, Record<RoleName, number>> {
  const result = new Map<string, Record<RoleName, number>>();
  for (const name in Game.creeps) {
    const creep = Game.creeps[name];
    const room = creep.memory.home ?? creep.room?.name;
    const role = creep.memory.role;
    if (!room || !role) continue;
    const counts = result.get(room) ?? emptyCounts();
    if (role in counts) counts[role]++;
    result.set(room, counts);
  }
  return result;
}

function spawnsByRoom(): Map<string, StructureSpawn[]> {
  const result = new Map<string, StructureSpawn[]>();
  for (const spawn of Object.values(Game.spawns)) {
    const list = result.get(spawn.room.name) ?? [];
    list.push(spawn);
    result.set(spawn.room.name, list);
  }
  return result;
}

export function runSpawning(): void {
  const aliveByRoom = countAliveByRoom();

  spawnsByRoom().forEach((spawns, roomName) => {
    const queue = queueFor(roomName);
    const alive = aliveByRoom.get(roomName) ?? emptyCounts();
    planSpawns(queue, alive, {
      ...economyDemand(Game.rooms[roomName], alive),
      ...expansionDemand(Game.rooms[roomName]),
      defender: defendersWanted(roomName)
    });

    const spawn = spawns.find(s => !s.spawning);
    const request = queue.peek();
    if (!spawn || !request) return;

    // Gdy nikt nie dowozi energii, budujemy z tego, co jest teraz (awaria); normalnie czekamy na pełne extensiony.
    const room = spawn.room;
    const budget = alive.harvester + alive.hauler === 0 ? room.energyAvailable : room.energyCapacityAvailable;
    const body = bodyFor(request.role, budget);
    // Czekamy zamiast pomijać żądanie: inaczej tańsze role głodziłyby ważniejsze.
    if (body.length === 0 || bodyCost(body) > room.energyAvailable) return;

    // Role podróżujące dostają cel z aktualnego planu przejęcia (zwiadowca wybiera sobie cel sam).
    const target = TRAVELLERS.includes(request.role) ? Memory.expansion?.target : undefined;
    const result = spawn.spawnCreep(body, `${request.role}-${roomName}-${Game.time}`, {
      memory: { role: request.role, home: roomName, ...(target ? { target } : {}) }
    });
    if (result === OK) queue.dequeue();
  });
}
