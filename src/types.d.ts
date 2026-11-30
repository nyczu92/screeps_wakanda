type RoleName = "harvester" | "upgrader" | "builder" | "defender" | "miner" | "hauler" | "scout" | "claimer" | "pioneer";

interface CreepMemory {
  role: RoleName;
  /** Pokój macierzysty (tam spawnowany i tam pracuje); kolejki i zadania są liczone per pokój. */
  home?: string;
  /** Aktualny stan maszyny stanów danej roli (np. "harvest", "deliver"). */
  state?: string;
  /** Źródło przypisane na stałe (cache, żeby nie szukać ścieżki co tick). */
  sourceId?: string;
  /** Pokój docelowy podróży (zwiadowca, claimer, pionier). */
  target?: string;
}

/** Co zwiadowca wie o pokoju (zapisujemy tylko to, co potrzebne do decyzji o przejęciu). */
interface RoomIntel {
  t: number;
  sources: number;
  hasController: boolean;
  owner?: string;
  reservedBy?: string;
}

/** Trwający plan przejęcia nowego pokoju. */
interface Expansion {
  from: string;
  target: string;
  since: number;
}

interface Memory {
  /** Przełącznik ekspansji: bot sam przejmuje pokoje tylko po `Memory.autoExpand = true` (wpisz w konsoli gry). */
  autoExpand?: boolean;
  intel?: Record<string, RoomIntel>;
  expansion?: Expansion;
  /** Pokoje, których przejęcie się nie powiodło (nie próbujemy ich w kółko). */
  avoid?: string[];
}
