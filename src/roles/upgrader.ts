import { StateMachine } from "fsm/stateMachine";
import { gatherEnergy, isEmpty, isFull, upgradeController } from "./common";

type S = "harvest" | "upgrade";

export const upgrader: StateMachine<S> = {
  initial: "harvest",
  states: {
    harvest: {
      transition: creep => (isFull(creep) ? "upgrade" : undefined),
      act: gatherEnergy
    },
    upgrade: {
      transition: creep => (isEmpty(creep) ? "harvest" : undefined),
      act: upgradeController
    }
  }
};
