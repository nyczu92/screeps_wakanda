// Świeże, puste Game i Memory przed każdym testem: testy nie mogą zależeć od siebie nawzajem.
beforeEach(() => {
  Object.assign(global, {
    Game: { creeps: {}, rooms: {}, spawns: {}, time: 100, getObjectById: jest.fn() },
    Memory: { creeps: {} }
  });
});
