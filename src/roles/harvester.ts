import { StateMachine } from "fsm/stateMachine";
import { board } from "tasks";
import { MOVE_OPTS, harvestSource, isEmpty, isFull, upgradeController } from "./common";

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
      act: creep => {
        const task = board.claim(creep.name, ["refill"], creep.room.name);
        if (!task) {
          upgradeController(creep); // baza pełna: nie stój bezczynnie
          return;
        }
        const target = Game.getObjectById(task.targetId as Id<StructureSpawn | StructureExtension>);
        if (!target || target.store.getFreeCapacity(RESOURCE_ENERGY) === 0) {
          board.complete(creep.name); // nieaktualne: następny tick weźmie kolejne
          return;
        }
        if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
          creep.moveTo(target, MOVE_OPTS);
        }
      }
    }
  }
};
