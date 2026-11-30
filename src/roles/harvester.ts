import { StateMachine } from "fsm/stateMachine";
import { harvestNearest, isEmpty, isFull, upgradeController } from "./common";

type S = "harvest" | "deliver";

export const harvester: StateMachine<S> = {
  initial: "harvest",
  states: {
    harvest: {
      transition: creep => (isFull(creep) ? "deliver" : undefined),
      act: harvestNearest
    },
    deliver: {
      transition: creep => (isEmpty(creep) ? "harvest" : undefined),
      act: creep => {
        const target = creep.pos.findClosestByPath(FIND_MY_STRUCTURES, {
          filter: s =>
            (s.structureType === STRUCTURE_SPAWN || s.structureType === STRUCTURE_EXTENSION) &&
            (s as StructureSpawn | StructureExtension).store.getFreeCapacity(RESOURCE_ENERGY) > 0
        });
        if (!target) {
          upgradeController(creep); // baza pełna: nie stój bezczynnie
        } else if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
          creep.moveTo(target);
        }
      }
    }
  }
};
