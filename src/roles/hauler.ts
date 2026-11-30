import { containersIn } from "cache/structures";
import { StateMachine } from "fsm/stateMachine";
import { MOVE_OPTS, deliverEnergy, isEmpty } from "./common";

type S = "pickup" | "deliver";

/** Kontener z największym zapasem energii (czysta decyzja: łatwa do testu). */
export function fullestContainer<T extends { store: { getUsedCapacity(r?: ResourceConstant): number | null } }>(
  containers: T[]
): T | undefined {
  let best: T | undefined;
  let bestEnergy = 0;
  for (const c of containers) {
    const energy = c.store.getUsedCapacity(RESOURCE_ENERGY) ?? 0;
    if (energy > bestEnergy) {
      best = c;
      bestEnergy = energy;
    }
  }
  return best;
}

/** Ruszamy z ładunkiem, gdy mamy co najmniej połowę pojemności: spawn nie czeka na pełne objuczenie. */
const loadedEnough = (creep: Creep): boolean =>
  creep.store.getUsedCapacity() > 0 && creep.store.getUsedCapacity() * 2 >= creep.store.getCapacity();

export const hauler: StateMachine<S> = {
  initial: "pickup",
  states: {
    pickup: {
      transition: creep => (loadedEnough(creep) ? "deliver" : undefined),
      act: creep => {
        const container = fullestContainer(containersIn(creep.room));
        if (container && creep.withdraw(container, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
          creep.moveTo(container, MOVE_OPTS);
        }
      }
    },
    deliver: {
      transition: creep => (isEmpty(creep) ? "pickup" : undefined),
      act: creep => deliverEnergy(creep, () => undefined) // brak zadań: czekamy z ładunkiem
    }
  }
};
