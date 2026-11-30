import { memoryHack } from "cache/memoryHack";
import { measure, report, resetProfile } from "cpu/profiler";
import { bus } from "eventing/eventBus";
import { registerDefense } from "eventing/defense";
import { registerLogger } from "eventing/logger";
import { RoomMonitor } from "eventing/roomMonitor";
import { snapshotRooms } from "eventing/snapshot";
import { ErrorMapper } from "utils/ErrorMapper";
import { planExpansion } from "expansion";
import { recordIntel } from "expansion/intel";
import { runCreep } from "roles";
import { runSpawning } from "spawning";
import { describePlan, planBase } from "planning";
import { board, planTasks } from "tasks";
import { runTowers } from "towers";

declare global {
  interface Memory {
    uuid: number;
    log: any;
  }
}
// Komendy do konsoli gry: profile() wypisuje statystyki CPU, profileReset() je zeruje, plan() pokazuje plan budowy.
declare const global: {
  log: any;
  profile: () => string;
  profileReset: () => void;
  plan: () => string;
};
global.profile = report;
global.profileReset = resetProfile;
global.plan = describePlan;

// Subskrybenci podpinani raz na reset globala; producenci (monitor, sprzątanie pamięci) nie wiedzą, kto słucha.
registerDefense(bus);
registerLogger(bus);
const monitor = new RoomMonitor(bus);

// When compiling TS to JS and bundling with rollup, the line numbers and file names in error messages change
// This utility uses source maps to get the line numbers and file names of the original, TS source code
export const loop = ErrorMapper.wrapLoop(() => {
  memoryHack(); // zawsze pierwsze: przed dotknięciem Memory

  // Automatically delete memory of missing creeps
  for (const name in Memory.creeps) {
    if (!(name in Game.creeps)) {
      const dead = Memory.creeps[name];
      board.release(name); // zadanie zmarłego creepa wraca do kolejki
      bus.emit("creepDied", { name, role: dead.role, room: dead.home });
      delete Memory.creeps[name];
    }
  }

  measure("intel", recordIntel);
  measure("observe", () => monitor.update(snapshotRooms()));
  measure("planBase", planBase);
  measure("planTasks", planTasks);
  measure("planExpansion", planExpansion);
  measure("spawning", runSpawning);
  measure("towers", runTowers);
  for (const name in Game.creeps) {
    runCreep(Game.creeps[name]);
  }
});
