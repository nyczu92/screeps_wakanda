import { StateMachine } from "fsm/stateMachine";
import { builder } from "./builder";

type S = "travel" | "harvest" | "build";

/**
 * Pionier = builder z dodatkową fazą dojazdu do nowego pokoju. Stany `harvest` i `build` są te same co u buildera
 * (składanie maszyn z gotowych klocków): zbiera energię na miejscu i buduje spawn, a gdy nie ma co budować, ulepsza kontroler.
 */
export const pioneer: StateMachine<S> = {
  initial: "travel",
  states: {
    travel: {
      transition: creep => (creep.room.name === creep.memory.target ? "harvest" : undefined),
      act: creep => {
        const target = creep.memory.target;
        if (target) creep.moveTo(new RoomPosition(25, 25, target), { reusePath: 50, range: 22 });
      }
    },
    harvest: builder.states.harvest,
    build: builder.states.build
  }
};
