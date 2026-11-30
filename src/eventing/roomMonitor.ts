import { EventBus } from "./eventBus";

export interface RoomSnapshot {
  hostiles: number;
  level: number;
}

/**
 * Zamienia kolejne "zdjęcia" stanu pokoi na zdarzenia, tylko gdy coś się ZMIENIA
 * (wyzwalanie na zboczu), a nie co tick. Czysta logika, bez zależności od Game.
 *  - hostileSpotted: liczba wrogów rośnie (także 0 -> n),
 *  - hostilesCleared: n -> 0,
 *  - controllerUpgraded: wzrost poziomu kontrolera.
 */
export class RoomMonitor {
  private readonly previous = new Map<string, RoomSnapshot>();

  constructor(private readonly bus: EventBus) {}

  update(current: Record<string, RoomSnapshot>): void {
    for (const room of Object.keys(current)) {
      const now = current[room];
      const before = this.previous.get(room);

      if (now.hostiles > (before?.hostiles ?? 0)) {
        this.bus.emit("hostileSpotted", { room, count: now.hostiles });
      } else if (now.hostiles === 0 && before && before.hostiles > 0) {
        this.bus.emit("hostilesCleared", { room });
      }

      if (before && now.level > before.level) {
        this.bus.emit("controllerUpgraded", { room, level: now.level });
      }
      this.previous.set(room, now);
    }

    for (const room of [...this.previous.keys()]) {
      if (!(room in current)) this.previous.delete(room); // pokój utracony
    }
  }
}
