# screeps-ts

Bot do Screeps: World w TypeScript (strict) + Rollup. Projekt do nauki programowania i przygotowania do rozmów kwalifikacyjnych.

## Komendy

- `npm run build` – kompilacja do `dist/main.js`
- `npm run push-local` – build + kopia do lokalnego folderu gry (serwer prywatny)
- `npm run push-main` – build + upload na screeps.com przez token (`screeps.json`, poza gitem)

## Poziom 0: setup

**Problem:** gra uruchamia jeden plik JS, a ja chcę pisać typowany, modułowy kod i mieć powtarzalny deploy.
**Rozwiązanie:** starter `screepers/screeps-typescript-starter`; Rollup bundluje moduły TS do jednego `main.js`, a skrypt kopiuje wynik do folderu gry albo wysyła przez API z tokenem.
**Kompromis:** bundle i sourcemapy to dodatkowy krok builda, ale zyskuję typy, `strict` i testowalność; sekrety trzymam w `screeps.json` (w `.gitignore`).

## Poziom 1: role jako maszyna stanów

**Problem:** logika roli w jednej funkcji z `if (creep.memory.working) ... else ...` szybko puchnie i nie da się jej przetestować bez gry.
**Rozwiązanie:** generyczna maszyna stanów (`src/fsm/stateMachine.ts`). Każdy stan to `transition` (czysta decyzja o zmianie stanu) i `act` (rozkaz dla creepa); stan żyje w `creep.memory.state`. Role (`harvester`, `upgrader`, `builder`) to tylko dane opisujące stany.
**Kompromis:** więcej plików i abstrakcji niż przy prostych if-ach, ale nowa rola to ~20 linii deklaratywnego opisu, a przejścia da się testować na atrapach creepów.

## Poziom 2: kolejka spawnu i system zadań

**Problem:** spawner z `if (liczba < cel)` nie ma pojęcia o ważności (harvester przed builderem) i wybiera tylko jedną rzecz na tick; creepy same szukają celów (`findClosestByPath`), więc kilku bierze to samo i dużo CPU idzie na wyszukiwanie.
**Rozwiązanie:** ręcznie napisany kopiec binarny (`PriorityQueue`, stabilny, push/pop w O(log n)) napędza kolejkę spawnu i tablicę zadań (`refill`, `build`). Planner raz na 5 ticków zamienia stan pokoju na zadania, creep tylko je „claimuje"; dodawanie jest idempotentne (deterministyczne id), a zadanie zmarłego creepa wraca do kolejki.
**Kompromis:** kolejka i tablica żyją w pamięci globala, nie w `Memory`: nie płacimy za JSON, ale po resecie globala tracimy stan (planner odbudowuje go z gry w kilka ticków). Spawner czeka na energię na szczycie kolejki zamiast pomijać żądanie, kosztem chwilowej bezczynności.

## Poziom 3: testy jednostkowe bez gry (Jest)

**Problem:** kod Screeps zależy od globalnych `Game`, `Memory` i stałych (`OK`, `FIND_*`), których nie ma w Node, więc nie da się go uruchomić poza grą, a debugowanie w grze jest wolne.
**Rozwiązanie:** Jest + ts-jest; stałe i świeże `Game`/`Memory` ustawiają pliki setup przed każdym testem, a creepy to atrapy z `jest.fn()`, dzięki czemu sprawdzam wywołania (`transfer`, `moveTo`). Czystą logikę (kopiec, kolejka, ciało creepa, tablica zadań) testuję bez żadnych mocków, a role i planner na atrapach pokoju.
**Kompromis:** atrapy są uproszczeniem (np. `find` ignoruje filtr), więc testy nie zastąpią próby w grze; im więcej logiki jest czystej, tym mniej mocków i tym lepiej. Singletony modułów (`board`) wymagają sprzątania po testach lub `jest.resetModules()`.

## Poziom 4: wydajność CPU

**Problem:** limit na shardzie 3 to 20 CPU na tick, a najdroższe rzeczy to pathfinding (`findClosestByPath` co tick dla każdego creepa) i parsowanie/serializacja całego `Memory`. Bez pomiarów nie wiadomo, co optymalizować.
**Rozwiązanie:** `measure()` opakowuje fragmenty pętli i zbiera statystyki w globalu (konsola: `profile()`); każdy creep dostaje na stałe przypisane źródło (`memory.sourceId`, rozkładane po najmniej obciążonych), listę źródeł pokoju trzymam w cache bez wygasania, a `cachedPerTick` memoizuje obliczenia w obrębie jednego ticka. Ruch używa `reusePath: 10`, a `memoryHack` ponownie wykorzystuje sparsowany `Memory` z poprzedniego ticka zamiast parsować od nowa.
**Kompromis:** cache oznacza ryzyko nieaktualnych danych (dlatego wygasanie per tick lub tylko dla danych statycznych), a `memoryHack` opiera się na nieudokumentowanym `RawMemory._parsed`, więc może przestać działać po zmianie silnika; oszczędność CPU kupuję złożonością i trudniejszym debugowaniem.

## Poziom 5: planowanie bazy (BFS i distance transform)

**Problem:** gdzie postawić extensiony, żeby nie zablokować przejść, nie przywierać do ścian i nie zasłonić źródeł? Ręczne klikanie nie skaluje się na wiele pokoi.
**Rozwiązanie:** teren pokoju to siatka 50×50. BFS z wielu źródeł naraz (`floodFill`, O(n), ruch w 8 kierunkach) daje odległości od spawnu po realnych przejściach, a transformata odległościowa (`distanceTransform`, dwa przebiegi) mówi, ile wolnej przestrzeni jest wokół pola. Planner bierze pola z pełnym otoczeniem podłogi, w szachownicy (przejścia dla creepów), najbliższe spawnowi, z pominięciem budynków oraz sąsiedztwa źródeł i kontrolera; wynik jest deterministyczny. Place budowy powstają dopiero do limitu RCL i po maks. 5 naraz.
**Kompromis:** BFS liczy każdy krok tak samo, a bagna kosztują więcej (dokładniejszy byłby Dijkstra z kolejką priorytetową), a szachownica marnuje część miejsca. Za to cała logika jest czystą funkcją na siatce, więc testuję ją na rysunkach ASCII, bez gry.

## Poziom 6: wiele pokoi i obrona (event bus / observer)

**Problem:** wykrywanie zagrożenia, reakcja (obrońcy), logi i statystyki splatają się w jednej pętli, a globalna kolejka spawnu i tablica zadań zakładają jeden pokój, więc creep z jednego pokoju mógłby przejąć zadanie drugiego.
**Rozwiązanie:** typowana szyna zdarzeń (`EventBus`, wzorzec Observer): `RoomMonitor` porównuje kolejne zdjęcia stanu pokoi i emituje zdarzenia tylko na zboczu (`hostileSpotted`, `hostilesCleared`, `controllerUpgraded`), pętla sprzątania emituje `creepDied`. Obrona i logger to niezależni subskrybenci, a spawner czyta z obrony zapotrzebowanie na obrońców (`defender`, ciało `[ATTACK,MOVE]×n`, 1–3 sztuki). Kolejki spawnu i zadania są teraz per pokój (`memory.home`), więc pokoje działają niezależnie.
**Kompromis:** luźne powiązanie ułatwia rozbudowę (nowy subskrybent nie rusza producenta) i test, ale utrudnia śledzenie przepływu, a błąd handlera trzeba izolować, żeby nie przerwał ticka. Liczba wrogów jest tylko w górę (spadek bez zdarzenia), a skan wrogów w każdym pokoju co tick kosztuje CPU, więc wynik `find` jest cache'owany na tick i współdzielony z obrońcami.

## Poziom 7: górnicy, nosiciele i kontenery

**Problem:** harvester sam kopie i sam nosi, więc połowę czasu chodzi, a każdy krok to komenda kosztująca CPU; źródło nigdy nie jest wykorzystane w pełni.
**Rozwiązanie:** rozdzielenie producenta i konsumenta buforem. Górnik (`WORK`×n, jedno `MOVE`) staje na kontenerze przy źródle i tylko kopie, nosiciel (`CARRY`/`MOVE`) zawozi energię zadaniami `refill` z tej samej tablicy zadań. Planner stawia kontener przy każdym źródle (czysta funkcja `planStructures` + BFS do wyboru pola najbliższego spawnowi), a zapotrzebowanie na górników i nosicieli wynika z liczby źródeł z kontenerem.
**Kompromis:** harvestery zostają jako awaria (cel spada do 0 dopiero, gdy komplet górników i nosicieli żyje, i wraca po ich śmierci), co kosztuje chwilową histerezę; nosiciele wybierają „najpełniejszy kontener", więc mogą się tłoczyć, a wymiana na przydział per kontener to osobne zadanie.

## Poziom 8: drogi (Dijkstra)

**Problem:** creepy chodzą po bagnach i objazdach, a ręczne układanie dróg się nie skaluje; BFS nie wystarcza, bo pola mają różny koszt (bagno ≈ 5× droższe od równiny).
**Rozwiązanie:** Dijkstra na siatce z wagami, oparty na własnym kopcu z Poziomu 2 (leniwe usuwanie wpisów zamiast zmniejszania klucza). Z jednego uruchomienia ze spawnu odtwarzam najtańsze ścieżki do źródeł i kontrolera (do pola sąsiadującego, bo na obiekcie nie da się stanąć), a ich pola stają się planem dróg. Trasy rezerwuję od początku, więc extensiony ich nie zablokują, a drogi powstają dopiero na poziomie 3, po extensionach.
**Kompromis:** pomijam bagna przy budowie (droga na bagnie kosztuje 5× więcej), więc trasa może mieć „dziury" na bagnie, a plan jest liczony raz z samego terenu i nie uwzględnia faktycznego ruchu creepów (dokładniejsza byłaby mapa cieplna ich kroków).

## Poziom 9: wieże i naprawy

**Problem:** obrońcy-creepy są drogie i wolne (spawn, dojazd), a drogi i kontenery się rozpadają, więc bez konserwacji infrastruktura z Poziomów 7 i 8 po czasie znika.
**Rozwiązanie:** wieża strzela do najbliższego wroga (`findClosestByRange`, tańsze od wyszukiwania ścieżki), a w spokoju co 10 ticków naprawia najbardziej uszkodzoną drogę lub kontener (`pickRepairTarget`, czysta funkcja po odsetku wytrzymałości), zostawiając rezerwę energii na strzały. Planner stawia wieżę przed extensionami, a tablica zadań dowozi do niej energię z tym samym priorytetem co do spawnu.
**Kompromis:** wieża to stały koszt energii i jedna z niewielu rzeczy, której nie da się „wyłączyć" w ataku, a jej celność spada z odległością; obrońcy-creepy zostają jako uzupełnienie, bo wieża sama nie zatrzyma silnego najazdu, i nie ma osobnej roli naprawiacza (naprawy tylko dróg i kontenerów, bez murów).

## Poziom 10: zwiad i przejmowanie nowych pokoi

**Problem:** jeden pokój ma skończoną liczbę źródeł, a przejęcie drugiego wymaga wiedzy (który pokój jest wolny i bogaty), wyprawy (claimer), a potem zbudowania tam spawnu od zera.
**Rozwiązanie:** zwiadowca (`[MOVE]`) odwiedza pokoje wskazane przez BFS po grafie pokoi (ten sam algorytm co flood fill, tylko na innym grafie), a `recordIntel` zapisuje w `Memory` skrót wiedzy o każdym widocznym pokoju. Czysta funkcja `pickClaimTarget` ocenia kandydatów (źródła na plus, odległość na minus), `planExpansion` wybiera pokój-matkę i cel, claimer `[CLAIM, MOVE]` przejmuje kontroler, a dwóch pionierów (to builder z fazą dojazdu, złożony z gotowych stanów) buduje spawn w miejscu wybranym przez `planSpawnSite` (przestronne pole blisko źródeł i kontrolera).
**Kompromis:** przejęcie zajmuje slot GCL i trudno je cofnąć, więc bot zaczyna wyprawę tylko po `Memory.autoExpand = true`, a nieudane cele trafiają na listę `Memory.avoid` po 5000 ticków; nie ma jeszcze zdalnego kopania, obrony nowego pokoju przed startem spawnu ani obsługi odmowy `claimController` (np. brak GCL), więc taka wyprawa po prostu wygasa.

### Poprawka do Poziomu 7: nadwyżka energii musi mieć odbiorcę

**Problem:** gdy cele zatrudnienia są spełnione, spawn stoi z pełną energią, a górnicy i nosiciele zapełniają kontenery, z których nikt nie korzysta (upgrader i builder kopały samodzielnie).
**Rozwiązanie:** upgrader i builder biorą energię z najpełniejszego kontenera, ale tylko gdy baza (spawn i extensiony) jest pełna, a w kontenerze leży co najmniej 100 energii; inaczej kopią sami, a nosiciele mają pierwszeństwo do energii z kontenerów. Do tego liczba upgraderów rośnie o 1 na każde 1500 energii w kontenerach (maks. 4), też tylko przy pełnej bazie.
**Kompromis:** to prosta reguła progowa bez sprzężenia zwrotnego: kolejka nie anuluje zamówień, gdy nadwyżka zniknie, więc możliwe jest chwilowe przeszacowanie, a więcej upgraderów to więcej CPU (ok. 0,22 na creepa).
