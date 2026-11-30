import { PriorityQueue } from "ds/PriorityQueue";

export interface SpawnRequest {
  role: RoleName;
  /** Mniejsza liczba = ważniejsze. */
  priority: number;
}

/**
 * Kolejka próśb o spawn. Żyje w pamięci globala (nie w Memory): to tylko cache,
 * który planner odbudowuje z aktualnego stanu świata, więc nie płacimy za serializację JSON.
 */
export class SpawnQueue {
  private readonly queue = new PriorityQueue<SpawnRequest>((a, b) => a.priority - b.priority);

  enqueue(request: SpawnRequest): void {
    this.queue.push(request);
  }

  peek(): SpawnRequest | undefined {
    return this.queue.peek();
  }

  dequeue(): SpawnRequest | undefined {
    return this.queue.pop();
  }

  countByRole(role: RoleName): number {
    return this.queue.items().filter(r => r.role === role).length;
  }
}
