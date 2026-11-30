import { measure } from "cpu/profiler";
import { runStateMachine, StateMachine } from "fsm/stateMachine";
import { builder } from "./builder";
import { harvester } from "./harvester";
import { upgrader } from "./upgrader";

const machines: Record<RoleName, StateMachine<any>> = { harvester, upgrader, builder };

export function runCreep(creep: Creep): void {
  const role = creep.memory.role;
  const machine = machines[role];
  if (machine) measure(`role:${role}`, () => runStateMachine(creep, machine));
}
