/* Tells new players a rule at the moment it first matters. The game waits until they tap. Each lesson is shown once, ever. */
globalThis.RatRaceLessons = (() => {
  'use strict';

  const STORE_KEY = 'rr-lessons';
  const SHORTEST_READING_MS = 600; // so that a tap meant for a mouth doesn't take the sign away unread
  const PICKS_BETWEEN = 2;         // room to play between two lessons

  // In order of importance: when several are due at once, the first one goes first.
  const LESSONS = [
    { id: 'deadly', isUrgent: true, text: 'A black mouth kills you. It still pays.', isDue: ({ isDeadly }) => isDeadly.some(Boolean) },
    { id: 'expenses', text: 'Every pick costs you your expenses.', isDue: ({ picks }) => picks > 0 },
    { id: 'family', text: 'Family makes time swing harder. Both ways.', isDue: ({ pair }) => pair.some(({ member }) => member) },
    { id: 'investment', text: 'An investment pays you on every pick.', isDue: ({ pair }) => pair.some(({ income }) => income > 0) },
  ];

  /** `show` gets a text, or null when the sign should go away. */
  function create({ store, show, now = () => performance.now() }) {
    const learned = new Set(store.get(STORE_KEY, []));
    let shownAt = null;      // null while no sign is up
    let nextFromPick = 0;

    function takeDown() {
      shownAt = null;
      show(null);
    }

    return {
      /** Call whenever the situation changes: { picks, pair, isDeadly }. Returns whether a sign went up. */
      notice(situation) {
        if (shownAt !== null) return false;
        const due = LESSONS.find(({ id, isUrgent, isDue }) =>
          !learned.has(id) && (isUrgent || situation.picks >= nextFromPick) && isDue(situation));
        if (!due) return false;
        learned.add(due.id);
        store.set(STORE_KEY, [...learned]);
        nextFromPick = situation.picks + PICKS_BETWEEN;
        shownAt = now();
        show(due.text);
        return true;
      },
      /** The player tapped. Returns whether the sign went away. */
      dismiss() {
        if (shownAt === null || now() - shownAt < SHORTEST_READING_MS) return false;
        takeDown();
        return true;
      },
      /** For a new run. */
      reset() {
        nextFromPick = 0;
        takeDown();
      },
    };
  }

  return { create, SHORTEST_READING_MS, PICKS_BETWEEN };
})();
