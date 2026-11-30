const REFRESH = 200; // ticków między odświeżeniami wiedzy o widocznym pokoju

export function snapshotIntel(room: Room, now: number): RoomIntel {
  const controller = room.controller;
  return {
    t: now,
    sources: room.find(FIND_SOURCES).length,
    hasController: !!controller,
    owner: controller?.owner?.username,
    reservedBy: controller?.reservation?.username
  };
}

/** Zapisuje wiedzę o każdym aktualnie widocznym pokoju (własne pokoje i te, w których stoi zwiadowca). */
export function recordIntel(): void {
  const intel = (Memory.intel = Memory.intel ?? {});
  for (const room of Object.values(Game.rooms)) {
    const known = intel[room.name];
    if (!known || Game.time - known.t >= REFRESH) intel[room.name] = snapshotIntel(room, Game.time);
  }
}
