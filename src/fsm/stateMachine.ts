/**
 * Minimalna maszyna stanów dla creepów.
 *
 * Stan zapisujemy w creep.memory.state (przeżywa reset kodu/globala), a logikę
 * trzymamy w kodzie. Każdy stan ma dwie odrębne rzeczy:
 *  - transition: czysta decyzja "czy zmieniam stan?" (łatwa do testu bez gry),
 *  - act: efekt uboczny, czyli faktyczny rozkaz dla creepa.
 */
export interface State<S extends string> {
  /** Zwraca nowy stan albo undefined, jeśli zostajemy w obecnym. */
  transition(creep: Creep): S | undefined;
  act(creep: Creep): void;
}

export interface StateMachine<S extends string> {
  initial: S;
  states: Record<S, State<S>>;
}

export function runStateMachine<S extends string>(creep: Creep, machine: StateMachine<S>): void {
  let current = (creep.memory.state as S | undefined) ?? machine.initial;
  if (!(current in machine.states)) current = machine.initial; // stary/nieznany stan z Memory

  const next = machine.states[current].transition(creep);
  if (next !== undefined) current = next;

  creep.memory.state = current;
  machine.states[current].act(creep);
}
