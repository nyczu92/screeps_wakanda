import { bus } from "eventing/eventBus";
import { CLAIMER_COST } from "spawning/body";
import { Candidate, expansionDemandFor, pickClaimTarget } from "./claim";
import { nextScoutTarget, roomDepths } from "./graph";
import { neighborsOf } from "./map";

const PLAN_INTERVAL = 100;
const TIMEOUT = 5000; // po tylu tickach porzucamy przejęcie, które nie doszło do skutku
const MAX_DEPTH = 3; // dalej niż 3 pokoje od matki nie sięgamy
const MOTHER_MIN_LEVEL = 3; // dopiero od RCL 3 (wieże, extensiony) stać nas na wyprawę
const SCOUT_CHECK_INTERVAL = 20;

const mine = (room: Room | undefined): boolean => !!room && !!room.controller && room.controller.my;
const hasSpawn = (roomName: string): boolean => Object.values(Game.spawns).some(s => s.room.name === roomName);

/** Wybiera pokój-matkę (najwyższy poziom, stać go na claimera) i cel, a przy okazji sprząta po zakończonych wyprawach. */
export function planExpansion(): void {
  if (Game.time % PLAN_INTERVAL !== 0) return;

  const current = Memory.expansion;
  // Przejęcie pokoju zajmuje slot GCL i trudno je cofnąć, więc nowych wypraw nie zaczynamy bez zgody gracza.
  if (!current && !Memory.autoExpand) return;
  if (current) {
    if (mine(Game.rooms[current.target]) && hasSpawn(current.target)) {
      bus.emit("expansionCompleted", { room: current.target });
      delete Memory.expansion;
    } else if (Game.time - current.since > TIMEOUT) {
      Memory.avoid = [...(Memory.avoid ?? []), current.target];
      delete Memory.expansion;
    }
    return;
  }

  const owned = Object.values(Game.rooms).filter(mine);
  if (owned.length >= Game.gcl.level) return; // limit GCL: nie wolno przejąć więcej pokoi

  const mother = owned
    .filter(r => r.controller!.level >= MOTHER_MIN_LEVEL && r.energyCapacityAvailable >= CLAIMER_COST && hasSpawn(r.name))
    .sort((a, b) => b.controller!.level - a.controller!.level)[0];
  if (!mother) return;

  const intel = Memory.intel ?? {};
  const candidates: Candidate[] = [];
  for (const [room, depth] of roomDepths(mother.name, neighborsOf, MAX_DEPTH)) {
    if (depth > 0 && intel[room]) candidates.push({ room, depth, intel: intel[room] });
  }
  const exclude = new Set([...owned.map(r => r.name), ...(Memory.avoid ?? [])]);
  const target = pickClaimTarget(candidates, exclude);
  if (!target) return;

  Memory.expansion = { from: mother.name, target, since: Game.time };
  bus.emit("expansionStarted", { from: mother.name, to: target });
}

// Czy jest jeszcze coś do zbadania: sprawdzamy rzadko, bo BFS po mapie świata nie jest darmowy.
const scoutCache = new Map<string, { t: number; needed: boolean }>();

function scoutNeeded(home: string): boolean {
  const cached = scoutCache.get(home);
  if (cached && Game.time - cached.t < SCOUT_CHECK_INTERVAL) return cached.needed;
  const needed = nextScoutTarget(home, neighborsOf, Memory.intel ?? {}, Game.time) !== undefined;
  scoutCache.set(home, { t: Game.time, needed });
  return needed;
}

/** Zapotrzebowanie na zwiadowców, claimerów i pionierów dla danego pokoju (do planowania spawnu). */
export function expansionDemand(room: Room | undefined): Partial<Record<RoleName, number>> {
  if (!room || !room.controller || !room.controller.my) return {};

  const demand: Partial<Record<RoleName, number>> = {};
  if (room.controller.level >= 2 && scoutNeeded(room.name)) demand.scout = 1;

  const expansion = Memory.expansion;
  if (expansion && expansion.from === room.name) {
    Object.assign(
      demand,
      expansionDemandFor({
        isMother: true,
        capacity: room.energyCapacityAvailable,
        targetOwned: mine(Game.rooms[expansion.target]),
        targetHasSpawn: hasSpawn(expansion.target)
      })
    );
  }
  return demand;
}
