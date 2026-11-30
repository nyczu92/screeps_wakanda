declare const global: any;

let lastMemory: unknown;
let lastTime = -1;

/**
 * Pomija koszt JSON.parse całej pamięci w każdym ticku.
 * Silnik parsuje `Memory` leniwie przy pierwszym dostępie w ticku. Jeśli globala nie
 * zresetowano (kolejny tick z rzędu), używamy obiektu z poprzedniego ticka zamiast parsować od nowa.
 * Uwaga: opiera się na nieudokumentowanym `RawMemory._parsed`, więc może przestać działać po zmianie silnika.
 * Wywołuj na samym początku loop(), przed pierwszym dotknięciem `Memory`.
 */
export function memoryHack(): void {
  if (typeof RawMemory === "undefined") return;
  const raw = RawMemory as any;

  if (lastMemory && Game.time === lastTime + 1) {
    delete global.Memory;
    global.Memory = lastMemory;
    raw._parsed = lastMemory;
  } else {
    void Memory; // wymusza parse w tym ticku; zapamiętujemy wynik na następny
    lastMemory = raw._parsed;
  }
  lastTime = Game.time;
}
