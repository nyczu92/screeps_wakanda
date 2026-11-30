import { StateMachine } from "fsm/stateMachine";
import { deliverEnergy, harvestSource, isEmpty, isFull, upgradeController } from "./common";

type S = "harvest" | "deliver";

export const harvester: StateMachine<S> = {
  initial: "harvest",
  states: {
    harvest: {
      transition: creep => (isFull(creep) ? "deliver" : undefined),
      act: harvestSource
    },
    deliver: {
      transition: creep => (isEmpty(creep) ? "harvest" : undefined),
      // baza pełna: nie stój bezczynnie, pomóż w upgrade
      act: creep => deliverEnergy(creep, upgradeController)
    }
  }
};
