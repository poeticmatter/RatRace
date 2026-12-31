/* Tells new players a rule at the moment it first matters. Each lesson is shown once, ever. */
globalThis.RatRaceLessons = (() => {
  'use strict';

  const STORE_KEY = 'rr-lessons';
  const SHORTEST_READING_MS = 600; // so that a stray tap doesn't take the sign away unread
  const PICKS_BETWEEN = 2;         // room to play between two lessons

  const EXPENSES = 'expenses';
  const orNull = side => side < 0 ? null : side;

  // `findSubject` tells what the lesson is about right now: the side of a choice, EXPENSES, or null when it isn't due.
  // In order of importance: when several are due at once, the first one goes first.
  const LESSONS = [
    { id: 'deadly', isUrgent: true, text: 'A black mouth kills you. It still pays.', findSubject: ({ isDeadly }) => orNull(isDeadly.indexOf(true)) },
    { id: 'expenses', text: 'Every pick costs you your expenses.', findSubject: ({ picks }) => picks > 0 ? EXPENSES : null },
    { id: 'family', text: 'Family makes time swing harder. Both ways.', findSubject: ({ pair }) => orNull(pair.findIndex(({ member }) => member)) },
    { id: 'investment', text: 'An investment pays you on every pick.', findSubject: ({ pair }) => orNull(pair.findIndex(({ income }) => income > 0)) },
  ];

  /** `show` gets { id, text, subject }, or null when the sign should go away. */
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
        const due = LESSONS.find(({ id, isUrgent, findSubject }) =>
          !learned.has(id) && (isUrgent || situation.picks >= nextFromPick) && findSubject(situation) !== null);
        if (!due) return false;
        learned.add(due.id);
        store.set(STORE_KEY, [...learned]);
        nextFromPick = situation.picks + PICKS_BETWEEN;
        shownAt = now();
        show({ id: due.id, text: due.text, subject: due.findSubject(situation) });
        return true;
      },
      /** The player tapped the sign. Returns whether the sign went away. */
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
