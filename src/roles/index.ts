import { measure } from "cpu/profiler";
import { runStateMachine, StateMachine } from "fsm/stateMachine";
import { builder } from "./builder";
import { defender } from "./defender";
import { harvester } from "./harvester";
import { hauler } from "./hauler";
import { miner } from "./miner";
import { upgrader } from "./upgrader";

const machines: Record<RoleName, StateMachine<any>> = { harvester, upgrader, builder, defender, miner, hauler };

export function runCreep(creep: Creep): void {
  const role = creep.memory.role;
  const machine = machines[role];
  if (machine) measure(`role:${role}`, () => runStateMachine(creep, machine));
}
