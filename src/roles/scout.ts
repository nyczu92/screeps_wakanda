import { nextScoutTarget, SCOUT_DEPTH, SCOUT_MAX_AGE } from "expansion/graph";
import { neighborsOf } from "expansion/map";
import { StateMachine } from "fsm/stateMachine";

type S = "explore";

/**
 * Zwiadowca ([MOVE], 50 energii) odwiedza po kolei pokoje bez wiedzy lub z nieaktualną wiedzą.
 * Samo zapisywanie wiedzy robi `recordIntel` dla każdego widocznego pokoju: zwiadowca tylko zapewnia widok.
 */
export const scout: StateMachine<S> = {
  initial: "explore",
  states: {
    explore: {
      transition: () => undefined,
      act: creep => {
        const home = creep.memory.home ?? creep.room.name;
        if (!creep.memory.target || creep.room.name === creep.memory.target) {
          // od aktualnego pokoju, nie od domu: najbliższy niezbadany, bez wracania przez dom po każdym
          creep.memory.target = nextScoutTarget(
            home,
            neighborsOf,
            Memory.intel ?? {},
            Game.time,
            SCOUT_DEPTH,
            SCOUT_MAX_AGE,
            creep.room.name
          );
        }
        const target = creep.memory.target;
        if (!target) return; // wszystko zbadane: czekamy

        // range 22: wystarczy wejść do pokoju, nie trzeba dochodzić do jego środka
        const result = creep.moveTo(new RoomPosition(25, 25, target), { reusePath: 50, range: 22 });
        if (result === ERR_NO_PATH) {
          // pokój nieosiągalny: zapisujemy "pusty" wpis, żeby nie próbować w kółko
          (Memory.intel = Memory.intel ?? {})[target] = { t: Game.time, sources: 0, hasController: false };
          creep.memory.target = undefined;
        }
      }
    }
  }
};
