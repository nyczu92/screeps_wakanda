// Świeże, puste Game i Memory przed każdym testem: testy nie mogą zależeć od siebie nawzajem.
beforeEach(() => {
  Object.assign(global, {
    Game: { creeps: {}, rooms: {}, spawns: {}, time: 100, getObjectById: jest.fn(), gcl: { level: 1 }, cpu: { getUsed: jest.fn(() => 0), limit: 20, bucket: 10000, tickLimit: 20 } },
    Memory: { creeps: {} }
  });
});
