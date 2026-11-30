import { containersIn } from "cache/structures";
import { fullestContainer } from "economy/containers";
import { StateMachine } from "fsm/stateMachine";
import { MOVE_OPTS, deliverEnergy, isEmpty } from "./common";

type S = "pickup" | "deliver";

export { fullestContainer }; // dla wstecznej zgodności importów; logika mieszka w economy/containers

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
