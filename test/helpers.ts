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
    store: { getUsedCapacity: () => used, getFreeCapacity: () => free },
    room: { name: "W1N1", controller: { id: "ctrl" } },
    harvest: jest.fn(),
    transfer: jest.fn(() => 0),
    build: jest.fn(() => 0),
    attack: jest.fn(() => 0),
    upgradeController: jest.fn(() => 0),
    moveTo: jest.fn(),
    pos: { findClosestByPath: jest.fn(), findClosestByRange: jest.fn() },
    ...rest
  };
}
