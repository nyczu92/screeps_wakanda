import { PriorityQueue } from "ds/PriorityQueue";

export type TaskKind = "refill" | "build";

export interface Task {
  /** Unikalny i deterministyczny (np. "refill:<id>"), dzięki temu to samo zadanie nie dubluje się w kolejce. */
  id: string;
  kind: TaskKind;
  targetId: string;
  /** Mniejsza liczba = ważniejsze. */
  priority: number;
}

/** Tablica zadań: osobny kopiec na rodzaj zadania, creep zgłasza się po najlepsze zadanie swoich rodzajów. */
export class TaskBoard {
  private readonly queues = new Map<TaskKind, PriorityQueue<Task>>();
  private readonly known = new Set<string>(); // zadania w kolejce lub przypisane
  private readonly assigned = new Map<string, Task>(); // nazwa creepa -> zadanie

  add(task: Task): boolean {
    if (this.known.has(task.id)) return false;
    this.known.add(task.id);
    this.queueFor(task.kind).push(task);
    return true;
  }

  /** Zwraca bieżące zadanie creepa (jeśli pasuje do rodzajów) albo przydziela najlepsze wolne. */
  claim(creepName: string, kinds: TaskKind[]): Task | undefined {
    const current = this.assigned.get(creepName);
    if (current) {
      if (kinds.includes(current.kind)) return current;
      this.release(creepName);
    }

    let best: Task | undefined;
    for (const kind of kinds) {
      const head = this.queues.get(kind)?.peek();
      if (head && (!best || head.priority < best.priority)) best = head;
    }
    if (!best) return undefined;

    this.queueFor(best.kind).pop();
    this.assigned.set(creepName, best);
    return best;
  }

  /** Zadanie wykonane albo nieaktualne: znika i może zostać utworzone na nowo przez planner. */
  complete(creepName: string): void {
    const task = this.assigned.get(creepName);
    if (!task) return;
    this.assigned.delete(creepName);
    this.known.delete(task.id);
  }

  /** Creep zginął lub zmienił rolę: zadanie wraca do kolejki. */
  release(creepName: string): void {
    const task = this.assigned.get(creepName);
    if (!task) return;
    this.assigned.delete(creepName);
    this.queueFor(task.kind).push(task);
  }

  private queueFor(kind: TaskKind): PriorityQueue<Task> {
    let q = this.queues.get(kind);
    if (!q) {
      q = new PriorityQueue<Task>((a, b) => a.priority - b.priority);
      this.queues.set(kind, q);
    }
    return q;
  }
}
