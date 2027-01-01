/* Ranking a finished run, signing it, and the leaderboard window. leaderboard.js talks to the server. */
globalThis.RatRaceBoard = (() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const PROBLEM_TEXT = {
    'offline': "Can't reach the leaderboard.",
    'different-rules': 'The leaderboard is being updated.',
    'not-counted': "This run couldn't be checked, so it isn't ranked.",
    'too-many-runs': 'Too many runs from your network. Try again in an hour.',
    'bad-initials': 'Use three letters, A to Z.',
    'blocked-initials': 'Please pick other initials.',
  };
  const problemText = error => PROBLEM_TEXT[error.code] ?? 'The leaderboard has a problem. Try again later.';

  const { boardOf, LAST_BOARD } = globalThis.RatRaceLeaderboard;
  const ORDINAL_ENDINGS = { one: 'st', two: 'nd', few: 'rd', other: 'th' };
  const ordinalRules = new Intl.PluralRules('en', { type: 'ordinal' });
  const ordinal = number => number + ORDINAL_ENDINGS[ordinalRules.select(number)];
  const boardName = board => ordinal(board) + (board === LAST_BOARD ? '+' : '');
  const placeText = ({ place, lives }) => `#${place} of the ${boardName(boardOf(lives.length))} generation`;

  function create({ leaderboard, describeEntry, money }) {
    let shownRun = null; // the run on the death screen; answers about older runs are ignored
    let openBoard = 1;   // the generation that the window shows

    function showPlace(text, { canSign = false } = {}) {
      $('place').textContent = text;
      $('sign').hidden = !canSign;
    }

    /** `finished` is { ticket, lives, firstName }. */
    async function rank(finished) {
      shownRun = finished;
      openBoard = boardOf(finished.lives.length);
      const showIfCurrent = (...message) => { if (shownRun === finished) showPlace(...message); };
      if (!finished.ticket || !finished.lives[0].picks.length) return showIfCurrent('This run is not ranked.');
      showIfCurrent('Finding your place…');
      try {
        const { place } = await leaderboard.finishRun(finished.ticket, finished);
        finished.place = place;
        if (leaderboard.hasSigned()) showIfCurrent(placeText(finished));
        else showIfCurrent(`${placeText(finished)}. Sign it:`, { canSign: true });
      } catch (error) {
        showIfCurrent(problemText(error));
      }
    }

    function clear() {
      shownRun = null;
      showPlace('');
    }

    async function sign(event) {
      event.preventDefault();
      const signing = shownRun;
      const button = $('sign').querySelector('button');
      button.disabled = true;
      try {
        await leaderboard.sign($('initials').value.trim().toUpperCase());
        if (shownRun === signing) showPlace(placeText(signing));
      } catch (error) {
        if (shownRun === signing) showPlace(problemText(error), { canSign: true });
      } finally {
        button.disabled = false;
      }
    }

    function row(entry) {
      const item = document.createElement('li');
      item.classList.toggle('you', entry.isYou);
      const cells = { rank: entry.place, who: `${entry.initials} · ${describeEntry(entry)}`, left: money(entry.score) };
      item.append(...Object.entries(cells).map(([className, textContent]) =>
        Object.assign(document.createElement('span'), { className, textContent })));
      return item;
    }

    const tabs = Array.from({ length: LAST_BOARD }, (_, index) =>
      Object.assign(document.createElement('button'), { textContent: boardName(index + 1), onclick: () => showBoard(index + 1) }));
    $('generations').append(...tabs);

    /** Loads the board of one generation into the window. */
    async function showBoard(board) {
      openBoard = board;
      tabs.forEach((tab, index) => tab.setAttribute('aria-pressed', String(index + 1 === board)));
      const showIfCurrent = (note, rows = []) => {
        if (openBoard !== board) return; // another tab was opened meanwhile
        $('boardnote').textContent = note;
        $('entries').replaceChildren(...rows);
      };
      showIfCurrent('Loading…');
      try {
        const entries = await leaderboard.loadBoard(board);
        showIfCurrent(entries.length ? '' : 'No run has ended here yet.', entries.map(row));
      } catch (error) {
        showIfCurrent(problemText(error));
      }
    }

    function open() {
      $('board').showModal();
      showBoard(openBoard);
    }

    $('closeboard').onclick = () => $('board').close();
    $('sign').onsubmit = sign;
    return { rank, clear, open, isOpen: () => $('board').open };
  }

  return { create, ordinal };
})();
