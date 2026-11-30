import { coveredSources } from "./containers";

/**
 * Dynamiczne cele zatrudnienia wynikające z infrastruktury pokoju.
 * Przy każdym źródle z kontenerem: 1 górnik + 1 nosiciel. Gdy komplet działa, harvesterów nie trzeba;
 * jeśli ktoś padnie, cel wraca do domyślnego i harvestery pełnią rolę awaryjną.
 */
export function economyDemand(
  room: Room | undefined,
  alive: Record<RoleName, number>
): Partial<Record<RoleName, number>> {
  if (!room) return {};
  const covered = coveredSources(room).length;
  if (covered === 0) return {};

  const demand: Partial<Record<RoleName, number>> = { miner: covered, hauler: covered };
  if (alive.miner >= covered && alive.hauler >= covered) demand.harvester = 0;
  return demand;
}
