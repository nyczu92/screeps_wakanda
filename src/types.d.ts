type RoleName = "harvester" | "upgrader" | "builder";

interface CreepMemory {
  role: RoleName;
  /** Aktualny stan maszyny stanów danej roli (np. "harvest", "deliver"). */
  state?: string;
}
