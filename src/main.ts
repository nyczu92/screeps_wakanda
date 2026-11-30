import { memoryHack } from "cache/memoryHack";
import { measure, report, resetProfile } from "cpu/profiler";
import { ErrorMapper } from "utils/ErrorMapper";
import { runCreep } from "roles";
import { runSpawning } from "spawning";
import { planBase } from "planning";
import { board, planTasks } from "tasks";

declare global {
  interface Memory {
    uuid: number;
    log: any;
  }
}
// Komendy do konsoli gry: profile() wypisuje statystyki CPU, profileReset() je zeruje.
declare const global: {
  log: any;
  profile: () => string;
  profileReset: () => void;
};
global.profile = report;
global.profileReset = resetProfile;

// When compiling TS to JS and bundling with rollup, the line numbers and file names in error messages change
// This utility uses source maps to get the line numbers and file names of the original, TS source code
export const loop = ErrorMapper.wrapLoop(() => {
  memoryHack(); // zawsze pierwsze: przed dotknięciem Memory

  // Automatically delete memory of missing creeps
  for (const name in Memory.creeps) {
    if (!(name in Game.creeps)) {
      board.release(name); // zadanie zmarłego creepa wraca do kolejki
      delete Memory.creeps[name];
    }
  }

  measure("planBase", planBase);
  measure("planTasks", planTasks);
  measure("spawning", runSpawning);
  for (const name in Game.creeps) {
    runCreep(Game.creeps[name]);
  }
});
