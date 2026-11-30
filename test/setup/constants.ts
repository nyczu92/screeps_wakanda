// Gra wstrzykuje stałe jako globalne zmienne; w Node ich nie ma. Wartości jak w prawdziwym API Screeps.
Object.assign(global, {
  OK: 0,
  ERR_NOT_IN_RANGE: -9,
  ERR_NO_PATH: -2,
  FIND_SOURCES: 105,
  FIND_STRUCTURES: 107,
  FIND_HOSTILE_CREEPS: 103,
  FIND_MY_SPAWNS: 112,
  TERRAIN_MASK_WALL: 1,
  TERRAIN_MASK_SWAMP: 2,
  FIND_SOURCES_ACTIVE: 104,
  FIND_MY_STRUCTURES: 108,
  FIND_MY_CONSTRUCTION_SITES: 114,
  STRUCTURE_SPAWN: "spawn",
  STRUCTURE_EXTENSION: "extension",
  STRUCTURE_CONTAINER: "container",
  STRUCTURE_TOWER: "tower",
  STRUCTURE_ROAD: "road",
  RESOURCE_ENERGY: "energy",
  WORK: "work",
  CARRY: "carry",
  MOVE: "move"
});

// RoomPosition to klasa gry; w testach wystarczy prosty nośnik współrzędnych.
(global as any).RoomPosition = class {
  constructor(public x: number, public y: number, public roomName: string) {}
};
