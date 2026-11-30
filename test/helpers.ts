/** Dostęp do atrapy Game/Memory bez walki z typami @types/screeps. */
export const mockGame = () => (global as any).Game;
export const mockMemory = () => (global as any).Memory;

interface CreepOptions {
  name?: string;
  state?: string;
  role?: string;
  used?: number;
  free?: number;
  [key: string]: unknown;
}

/** Atrapa creepa: tylko to, czego dotykają testowane funkcje; metody to jest.fn(), więc widać wywołania. */
export function fakeCreep({ name = "c1", state, role, used = 0, free = 50, ...rest }: CreepOptions = {}): any {
  return {
    name,
    memory: { role, state },
    store: { getUsedCapacity: () => used, getFreeCapacity: () => free, getCapacity: () => used + free },
    room: { name: "W1N1", controller: { id: "ctrl" } },
    pos: { x: 0, y: 0, findClosestByPath: jest.fn(), findClosestByRange: jest.fn() },
    harvest: jest.fn(),
    transfer: jest.fn(() => 0),
    withdraw: jest.fn(() => 0),
    build: jest.fn(() => 0),
    attack: jest.fn(() => 0),
    upgradeController: jest.fn(() => 0),
    moveTo: jest.fn(),
    ...rest
  };
}

/** Atrapa pokoju z konfigurowalnym `find` (po stałej FIND_*): wystarczy podać listy, resztę zwraca pustą. */
export function fakeRoom(name: string, finds: Record<number, unknown[]> = {}, extra: Record<string, unknown> = {}): any {
  return { name, find: jest.fn((type: number) => finds[type] ?? []), controller: { id: "ctrl", my: true }, ...extra };
}
