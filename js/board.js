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

  function create({ leaderboard, describeEntry, money }) {
    let shownRun = null; // the run on the death screen; answers about older runs are ignored

    function showPlace(text, { canSign = false } = {}) {
      $('place').textContent = text;
      $('sign').hidden = !canSign;
    }

    async function rank(finished) {
      shownRun = finished;
      const showIfCurrent = (...message) => { if (shownRun === finished) showPlace(...message); };
      if (!finished.ticket || !finished.picks.length) return showIfCurrent('This run is not ranked.');
      showIfCurrent('Finding your place…');
      try {
        const { place } = await leaderboard.finishRun(finished.ticket, finished.picks);
        finished.place = place;
        if (leaderboard.hasSigned()) showIfCurrent(`#${place} on the leaderboard`);
        else showIfCurrent(`This run is #${place}. Sign it:`, { canSign: true });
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
        if (shownRun === signing) showPlace(`#${signing.place} on the leaderboard`);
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

    async function open() {
      $('entries').replaceChildren();
      $('boardnote').textContent = 'Loading…';
      $('board').showModal();
      try {
        const entries = await leaderboard.loadBoard();
        $('entries').replaceChildren(...entries.map(row));
        $('boardnote').textContent = entries.length ? '' : 'Nobody has died yet.';
      } catch (error) {
        $('boardnote').textContent = problemText(error);
      }
    }

    $('closeboard').onclick = () => $('board').close();
    $('sign').onsubmit = sign;
    return { rank, clear, open, isOpen: () => $('board').open };
  }

  return { create };
})();
