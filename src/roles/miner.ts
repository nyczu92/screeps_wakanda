import { assignedSource } from "cache/sources";
import { containersIn } from "cache/structures";
import { containerNear, coveredSources } from "economy/containers";
import { StateMachine } from "fsm/stateMachine";
import { MOVE_OPTS, harvestSource, samePos } from "./common";

type S = "move" | "mine";

/** Górnik przypisany na stałe do źródła z kontenerem (równo: najmniej górników na źródło). */
function sourceOf(creep: Creep): Source | null {
  return assignedSource(
    creep,
    coveredSources(creep.room).map(s => s.id),
    "miner"
  );
}

function containerOf(creep: Creep): StructureContainer | undefined {
  const source = sourceOf(creep);
  return source ? containerNear(source.pos, containersIn(creep.room)) : undefined;
}

/**
 * Górnik staje na kontenerze przy źródle i tylko kopie. Energia kopana bez CARRY wpada do kontenera
 * pod nim, a nosiciele zawożą ją dalej: górnik nie wykonuje żadnych ruchów po ustawieniu się.
 */
export const miner: StateMachine<S> = {
  initial: "move",
  states: {
    move: {
      transition: creep => {
        const container = containerOf(creep);
        return !container || samePos(creep.pos, container.pos) ? "mine" : undefined;
      },
      act: creep => {
        const container = containerOf(creep);
        if (container) creep.moveTo(container, MOVE_OPTS);
      }
    },
    mine: {
      transition: creep => {
        const container = containerOf(creep);
        return container && !samePos(creep.pos, container.pos) ? "move" : undefined;
      },
      act: harvestSource
    }
  }
};
