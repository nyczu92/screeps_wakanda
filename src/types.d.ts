type RoleName = "harvester" | "upgrader" | "builder" | "defender" | "miner" | "hauler";

interface CreepMemory {
  role: RoleName;
  /** Pokój macierzysty (tam spawnowany i tam pracuje); kolejki i zadania są liczone per pokój. */
  home?: string;
  /** Aktualny stan maszyny stanów danej roli (np. "harvest", "deliver"). */
  state?: string;
  /** Źródło przypisane na stałe (cache, żeby nie szukać ścieżki co tick). */
  sourceId?: string;
}
