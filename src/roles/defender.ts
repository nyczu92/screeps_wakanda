import { hostilesIn } from "cache/hostiles";
import { StateMachine } from "fsm/stateMachine";
import { MOVE_OPTS } from "./common";

type S = "guard" | "attack";

export const defender: StateMachine<S> = {
  initial: "guard",
  states: {
    guard: {
      transition: creep => (hostilesIn(creep.room).length > 0 ? "attack" : undefined),
      act: () => {
        // czuwa w miejscu: ruch kosztuje CPU, a nie ma po co chodzić bez wroga
      }
    },
    attack: {
      transition: creep => (hostilesIn(creep.room).length === 0 ? "guard" : undefined),
      act: creep => {
        // findClosestByRange (odległość w linii) jest dużo tańsze niż ...ByPath
        const target = creep.pos.findClosestByRange(hostilesIn(creep.room));
        if (target && creep.attack(target) === ERR_NOT_IN_RANGE) {
          creep.moveTo(target, MOVE_OPTS);
        }
      }
    }
  }
};
