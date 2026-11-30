interface Stat {
  calls: number;
  total: number;
  max: number;
}

// Statystyki żyją w globalu (nie w Memory): pomiar nie może sam kosztować serializacji.
const stats = new Map<string, Stat>();

/** Mierzy CPU zużyte przez fn i dopisuje do statystyk pod etykietą. Zwraca wynik fn; błąd przepuszcza dalej. */
export function measure<T>(label: string, fn: () => T): T {
  const start = Game.cpu.getUsed();
  try {
    return fn();
  } finally {
    const used = Game.cpu.getUsed() - start;
    const stat = stats.get(label) ?? { calls: 0, total: 0, max: 0 };
    stat.calls++;
    stat.total += used;
    stat.max = Math.max(stat.max, used);
    stats.set(label, stat);
  }
}

export function resetProfile(): void {
  stats.clear();
}

/** Tabela dla konsoli, najdroższe na górze: wywołaj `profile()` w grze. */
export function report(): string {
  const rows = [...stats.entries()].sort((a, b) => b[1].total - a[1].total);
  const lines = rows.map(
    ([label, s]) =>
      `${label.padEnd(24)} calls=${String(s.calls).padStart(5)} avg=${(s.total / s.calls).toFixed(3)} max=${s.max.toFixed(3)} total=${s.total.toFixed(2)}`
  );
  const header = `CPU limit=${Game.cpu.limit} bucket=${Game.cpu.bucket} tickLimit=${Game.cpu.tickLimit}`;
  return [header, ...lines].join("\n");
}
