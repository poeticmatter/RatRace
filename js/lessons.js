/* Tells new players a rule at the moment it first matters. Each lesson is shown once, ever. */
globalThis.RatRaceLessons = (() => {
  'use strict';

  const STORE_KEY = 'rr-lessons';
  const SHORTEST_READING_MS = 600; // so that a stray tap doesn't take the sign away unread
  const PICKS_BETWEEN = 2;         // room to play between two lessons

  /** Where the first match is, as a lesson's subject: { place, index }, or null when nothing matches. */
  function firstIn(place, list, isMatch) {
    const index = list.findIndex(isMatch);
    return index < 0 ? null : { place, index };
  }
  const choiceWhere = isMatch => ({ pair }) => firstIn('choice', pair, isMatch);

  // `findSubject` tells what the lesson is about right now, or null when it isn't due.
  // When several are due at once, the first one goes first: rare offers before what comes back all the time.
  const LESSONS = [
    { id: 'deadly', isUrgent: true, text: 'A black mouth kills you. It still pays.', findSubject: ({ isDeadly }) => firstIn('choice', isDeadly, Boolean) },
    { id: 'fullClock', isUrgent: true, text: 'You can never have more than 10 seconds. The rest is lost.', findSubject: ({ isTimeLost }) => isTimeLost ? { place: 'clock' } : null },
    { id: 'divorce', text: 'Divorce costs time and money. Your time swings less.', findSubject: choiceWhere(({ leaver }) => leaver === 'spouse') },
    { id: 'spouse', text: 'Marriage makes time gains and losses 50% bigger. It fades.', findSubject: choiceWhere(({ member }) => member === 'spouse') },
    { id: 'pet', text: 'A pet makes time gains and losses a little bigger. For good.', findSubject: choiceWhere(({ member }) => member === 'dog' || member === 'cat') },
    { id: 'child', text: 'A child makes time gains and losses 30% bigger. It fades as they grow.', findSubject: choiceWhere(({ member }) => member === 'kid') },
    { id: 'grownChild', text: 'Your child grew up. Well: bigger time gains. Badly: bigger losses.', findSubject: ({ children }) => firstIn('child', children, ({ outcome }) => outcome !== null) },
    { id: 'investment', text: 'An investment pays you on every pick.', findSubject: choiceWhere(({ income }) => income > 0) },
    { id: 'expenses', text: 'Every pick costs you your expenses.', findSubject: ({ picks }) => picks > 0 ? { place: 'expenses' } : null },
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
      /** Call whenever the situation changes: { picks, pair, isDeadly, isTimeLost, children }. Returns whether a sign went up. */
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
