/** Katalog zdarzeń: nazwa -> kształt ładunku. Kompilator pilnuje, że emit i on zgadzają się co do typów. */
export interface GameEvents {
  hostileSpotted: { room: string; count: number };
  hostilesCleared: { room: string };
  creepDied: { name: string; role: RoleName; room?: string };
  controllerUpgraded: { room: string; level: number };
  expansionStarted: { from: string; to: string };
  expansionCompleted: { room: string };
}

type Handler<K extends keyof GameEvents> = (payload: GameEvents[K]) => void;

/**
 * Prosta szyna zdarzeń (wzorzec Observer / pub-sub): producent mówi "coś się stało",
 * nie wiedząc, kto słucha. Dzięki temu obrona, logi i statystyki nie są sklejone z kodem wykrywania.
 */
export class EventBus {
  private readonly handlers = new Map<keyof GameEvents, Handler<any>[]>();

  /** Zwraca funkcję wypisującą handler z subskrypcji. */
  on<K extends keyof GameEvents>(type: K, handler: Handler<K>): () => void {
    const list = this.handlers.get(type) ?? [];
    list.push(handler);
    this.handlers.set(type, list);
    return () => {
      const current = this.handlers.get(type) ?? [];
      this.handlers.set(
        type,
        current.filter(h => h !== handler)
      );
    };
  }

  /** Woła handlery po kolei. Błąd jednego nie przerywa reszty ani ticka. */
  emit<K extends keyof GameEvents>(type: K, payload: GameEvents[K]): void {
    for (const handler of [...(this.handlers.get(type) ?? [])]) {
      try {
        handler(payload);
      } catch (e) {
        console.log(`[eventBus] handler for "${type}" threw: ${e}`);
      }
    }
  }

  clear(): void {
    this.handlers.clear();
  }
}

export const bus = new EventBus();
