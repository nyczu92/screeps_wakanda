import { ErrorMapper } from "utils/ErrorMapper";
import { runCreep } from "roles";
import { runSpawning } from "spawning";
import { board, planTasks } from "tasks";

declare global {
  interface Memory {
    uuid: number;
    log: any;
  }
}
// Syntax for adding properties to `global` (ex "global.log")
declare const global: {
  log: any;
}

// When compiling TS to JS and bundling with rollup, the line numbers and file names in error messages change
// This utility uses source maps to get the line numbers and file names of the original, TS source code
export const loop = ErrorMapper.wrapLoop(() => {
  // Automatically delete memory of missing creeps
  for (const name in Memory.creeps) {
    if (!(name in Game.creeps)) {
      board.release(name); // zadanie zmarłego creepa wraca do kolejki
      delete Memory.creeps[name];
    }
  }

  planTasks();
  runSpawning();
  for (const name in Game.creeps) {
    runCreep(Game.creeps[name]);
  }
});
