import { runStateMachine, StateMachine } from "fsm/stateMachine";
import { builder } from "./builder";
import { harvester } from "./harvester";
import { upgrader } from "./upgrader";

const machines: Record<RoleName, StateMachine<any>> = { harvester, upgrader, builder };

export function runCreep(creep: Creep): void {
  const machine = machines[creep.memory.role];
  if (machine) runStateMachine(creep, machine);
}
