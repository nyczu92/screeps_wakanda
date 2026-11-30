// Koszty trzymamy lokalnie (a nie w BODYPART_COST), żeby czyste funkcje działały też w testach poza grą.
const COST: Record<string, number> = { work: 100, carry: 50, move: 50 };
const SET: BodyPartConstant[] = ["work", "carry", "move"];
const SET_COST = 200;
const MAX_SETS = 5;

export function bodyCost(body: BodyPartConstant[]): number {
  return body.reduce((sum, part) => sum + COST[part], 0);
}

/** Największe ciało [WORK,CARRY,MOVE]×n mieszczące się w budżecie; pusta tablica, gdy nie stać na nic. */
export function buildBody(budget: number): BodyPartConstant[] {
  const sets = Math.min(Math.floor(budget / SET_COST), MAX_SETS);
  const body: BodyPartConstant[] = [];
  for (const part of SET) {
    for (let i = 0; i < sets; i++) body.push(part);
  }
  return body;
}
