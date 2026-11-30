import { EventBus } from "./eventBus";

const MAX_DEFENDERS = 3;

// Subskrybent trzyma własny stan: które pokoje są atakowane i ilu jest wrogów.
const threats = new Map<string, number>();

/** Podpina obronę do szyny. Zwraca funkcję odpinającą (przydatna w testach). */
export function registerDefense(bus: EventBus): () => void {
  const offs = [
    bus.on("hostileSpotted", ({ room, count }) => {
      threats.set(room, count);
    }),
    bus.on("hostilesCleared", ({ room }) => {
      threats.delete(room);
    })
  ];
  return () => offs.forEach(off => off());
}

export function isUnderAttack(room: string): boolean {
  return threats.has(room);
}

/** Ilu obrońców potrzebuje pokój (spawner czyta to przy planowaniu). Zero, gdy spokój. */
export function defendersWanted(room: string): number {
  return Math.min(threats.get(room) ?? 0, MAX_DEFENDERS);
}

export function resetThreats(): void {
  threats.clear();
}
