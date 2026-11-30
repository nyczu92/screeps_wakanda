type RoleName = "harvester" | "upgrader" | "builder";

interface CreepMemory {
  role: RoleName;
  /** Aktualny stan maszyny stanów danej roli (np. "harvest", "deliver"). */
  state?: string;
  /** Źródło przypisane na stałe (cache, żeby nie szukać ścieżki co tick). */
  sourceId?: string;
}
