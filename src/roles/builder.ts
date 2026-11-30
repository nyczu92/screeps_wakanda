import { StateMachine } from "fsm/stateMachine";
import { harvestNearest, isEmpty, isFull, upgradeController } from "./common";

type S = "harvest" | "build";

export const builder: StateMachine<S> = {
  initial: "harvest",
  states: {
    harvest: {
      transition: creep => (isFull(creep) ? "build" : undefined),
      act: harvestNearest
    },
    build: {
      transition: creep => (isEmpty(creep) ? "harvest" : undefined),
      act: creep => {
        const site = creep.pos.findClosestByPath(FIND_MY_CONSTRUCTION_SITES);
        if (!site) {
          upgradeController(creep); // nic do budowy: pomóż w upgrade
        } else if (creep.build(site) === ERR_NOT_IN_RANGE) {
          creep.moveTo(site);
        }
      }
    }
  }
};
