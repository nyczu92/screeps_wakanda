import { StateMachine } from "fsm/stateMachine";
import { board } from "tasks";
import { MOVE_OPTS, harvestSource, isEmpty, isFull, upgradeController } from "./common";

type S = "harvest" | "build";

export const builder: StateMachine<S> = {
  initial: "harvest",
  states: {
    harvest: {
      transition: creep => (isFull(creep) ? "build" : undefined),
      act: harvestSource
    },
    build: {
      transition: creep => (isEmpty(creep) ? "harvest" : undefined),
      act: creep => {
        const task = board.claim(creep.name, ["build"], creep.room.name);
        if (!task) {
          upgradeController(creep); // nic do budowy: pomóż w upgrade
          return;
        }
        const site = Game.getObjectById(task.targetId as Id<ConstructionSite>);
        if (!site) {
          board.complete(creep.name); // ukończone lub usunięte
          return;
        }
        if (creep.build(site) === ERR_NOT_IN_RANGE) {
          creep.moveTo(site, MOVE_OPTS);
        }
      }
    }
  }
};
