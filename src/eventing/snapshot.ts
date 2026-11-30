import { hostilesIn } from "cache/hostiles";
import { RoomSnapshot } from "./roomMonitor";

/** Adapter Game -> dane dla monitora: stan własnych pokoi. Lista wrogów jest cache'owana na tick i współdzielona z obrońcami. */
export function snapshotRooms(): Record<string, RoomSnapshot> {
  const snapshot: Record<string, RoomSnapshot> = {};
  for (const room of Object.values(Game.rooms)) {
    if (!room.controller || !room.controller.my) continue;
    snapshot[room.name] = { hostiles: hostilesIn(room).length, level: room.controller.level };
  }
  return snapshot;
}
