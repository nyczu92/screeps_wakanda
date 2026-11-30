import { constructionSitesIn, containersIn } from "cache/structures";
import { coveredSources, totalEnergy } from "./containers";

/** Przy tylu placach budowy naraz (lub więcej) potrzebny jest drugi builder. */
export const EXTRA_BUILDER_SITES = 3;
export const MAX_BUILDERS = 2;
/** Każde tyle energii nadwyżki w kontenerach uzasadnia kolejnego upgradera. */
export const SURPLUS_PER_UPGRADER = 1500;
export const MAX_UPGRADERS = 4;

/**
 * Dynamiczne cele zatrudnienia wynikające z infrastruktury i stanu energii pokoju.
 *  - Przy każdym źródle z kontenerem: 1 górnik + 1 nosiciel. Gdy komplet działa, harvesterów nie trzeba;
 *    jeśli ktoś padnie, cel wraca do domyślnego i harvestery pełnią rolę awaryjną.
 *  - Dużo placów budowy: drugi builder, żeby kontenery i extensiony nie czekały tysiąc ticków.
 *  - Nadwyżka energii (baza pełna, a w kontenerach leży jej dużo): więcej upgraderów, bo kontenery
 *    zapełnione do końca to marnowana produkcja górników.
 */
export function economyDemand(
  room: Room | undefined,
  alive: Record<RoleName, number>
): Partial<Record<RoleName, number>> {
  if (!room) return {};
  const demand: Partial<Record<RoleName, number>> = {};

  const covered = coveredSources(room).length;
  if (covered > 0) {
    demand.miner = covered;
    demand.hauler = covered;
    if (alive.miner >= covered && alive.hauler >= covered) demand.harvester = 0;
  }

  if (constructionSitesIn(room).length >= EXTRA_BUILDER_SITES) demand.builder = MAX_BUILDERS;

  const baseFull = room.energyAvailable >= room.energyCapacityAvailable;
  if (baseFull) {
    const extra = Math.floor(totalEnergy(containersIn(room)) / SURPLUS_PER_UPGRADER);
    if (extra > 0) demand.upgrader = Math.min(1 + extra, MAX_UPGRADERS);
  }
  return demand;
}
