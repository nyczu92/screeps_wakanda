import { StateMachine } from "fsm/stateMachine";
import { MOVE_OPTS } from "./common";

type S = "travel" | "claim";

/** Claimer ([CLAIM, MOVE]) idzie do pokoju docelowego i przejmuje kontroler, po czym znika (nie ma już nic do roboty). */
export const claimer: StateMachine<S> = {
  initial: "travel",
  states: {
    travel: {
      transition: creep => (creep.room.name === creep.memory.target ? "claim" : undefined),
      act: creep => {
        const target = creep.memory.target;
        if (target) creep.moveTo(new RoomPosition(25, 25, target), { reusePath: 50, range: 22 });
      }
    },
    claim: {
      transition: creep => (creep.room.name !== creep.memory.target ? "travel" : undefined),
      act: creep => {
        const controller = creep.room.controller;
        if (!controller) return;
        if (controller.my) {
          creep.suicide(); // zadanie wykonane, zwalniamy miejsce w limicie creepów
          return;
        }
        if (creep.claimController(controller) === ERR_NOT_IN_RANGE) {
          creep.moveTo(controller, MOVE_OPTS);
        }
      }
    }
  }
};
