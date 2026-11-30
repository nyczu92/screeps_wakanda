// Kopiuje zbudowany dist/ do lokalnego folderu gry (ścieżka z screeps.json -> local.copyPath).
const fs = require("fs");
const path = require("path");

const target = require("../screeps.json").local.copyPath;
const dist = path.join(__dirname, "..", "dist");

for (const file of fs.readdirSync(dist)) {
  fs.copyFileSync(path.join(dist, file), path.join(target, file));
  console.log(`copied ${file} -> ${target}`);
}
