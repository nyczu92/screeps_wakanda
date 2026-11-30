// Koszty trzymamy lokalnie (a nie w BODYPART_COST), żeby czyste funkcje działały też w testach poza grą.
const COST: Record<string, number> = { work: 100, carry: 50, move: 50, attack: 80 };
const WORKER_SET: BodyPartConstant[] = ["work", "carry", "move"];
const DEFENDER_SET: BodyPartConstant[] = ["attack", "move"];
const MAX_SETS = 5;
const MAX_MINER_WORK = 5; // 5 części WORK = 10 energii/tick = pełne wydobycie źródła (3000 na 300 ticków)
const MAX_HAULER_SETS = 6;

export function bodyCost(body: BodyPartConstant[]): number {
  return body.reduce((sum, part) => sum + COST[part], 0);
}

/** Ciało = zestaw powtórzony n razy, każda część w swojej grupie (np. WORK,WORK,CARRY,CARRY,MOVE,MOVE). */
function repeatSet(set: BodyPartConstant[], budget: number, maxSets = MAX_SETS): BodyPartConstant[] {
  const sets = Math.min(Math.floor(budget / bodyCost(set)), maxSets);
  const body: BodyPartConstant[] = [];
  for (const part of set) {
    for (let i = 0; i < sets; i++) body.push(part);
  }
  return body;
}

/** Największe ciało [WORK,CARRY,MOVE]×n mieszczące się w budżecie; pusta tablica, gdy nie stać na nic. */
export function buildBody(budget: number): BodyPartConstant[] {
  return repeatSet(WORKER_SET, budget);
}

/** Obrońca: [ATTACK,MOVE]×n (130 energii za zestaw). */
export function buildDefenderBody(budget: number): BodyPartConstant[] {
  return repeatSet(DEFENDER_SET, budget);
}

/** Górnik: dużo WORK i jedno MOVE (po ustawieniu się na kontenerze już nie chodzi). */
export function buildMinerBody(budget: number): BodyPartConstant[] {
  const work = Math.min(Math.floor((budget - COST.move) / COST.work), MAX_MINER_WORK);
  if (work < 1) return [];
  return [...Array<BodyPartConstant>(work).fill("work"), "move"];
}

/** Nosiciel: [CARRY,MOVE]×n, czyli pełna prędkość także z ładunkiem na bezdrożach. */
export function buildHaulerBody(budget: number): BodyPartConstant[] {
  return repeatSet(["carry", "move"], budget, MAX_HAULER_SETS);
}

/** Wybór ciała dla roli. Pusta tablica = nie stać nas jeszcze na tę rolę. */
export function bodyFor(role: RoleName, budget: number): BodyPartConstant[] {
  switch (role) {
    case "defender":
      return buildDefenderBody(budget);
    case "miner":
      return buildMinerBody(budget);
    case "hauler":
      return buildHaulerBody(budget);
    default:
      return buildBody(budget);
  }
}
