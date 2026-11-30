// Koszty trzymamy lokalnie (a nie w BODYPART_COST), żeby czyste funkcje działały też w testach poza grą.
const COST: Record<string, number> = { work: 100, carry: 50, move: 50, attack: 80 };
const WORKER_SET: BodyPartConstant[] = ["work", "carry", "move"];
const DEFENDER_SET: BodyPartConstant[] = ["attack", "move"];
const MAX_SETS = 5;

export function bodyCost(body: BodyPartConstant[]): number {
  return body.reduce((sum, part) => sum + COST[part], 0);
}

/** Ciało = zestaw powtórzony n razy, każda część w swojej grupie (np. WORK,WORK,CARRY,CARRY,MOVE,MOVE). */
function repeatSet(set: BodyPartConstant[], budget: number): BodyPartConstant[] {
  const sets = Math.min(Math.floor(budget / bodyCost(set)), MAX_SETS);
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
