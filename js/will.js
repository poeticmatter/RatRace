/* The will: shows what each child would start with, and lets the player pick who to play next. */
globalThis.RatRaceWill = (() => {
  'use strict';

  const $ = id => document.getElementById(id);
  // The numbers behind these texts are in heirs.js.
  const TRAITS = {
    investor: { name: 'Investor', text: 'Investments cost half. Small money −25%.' },
    frugal: { name: 'Frugal', text: 'Expenses −25%. Big money never comes.' },
    gambler: { name: 'Gambler', text: 'More big money, and it pays +60%. Time gains −10%.' },
    workaholic: { name: 'Workaholic', text: 'Money costs half the time. Half as much family.' },
    romantic: { name: 'Romantic', text: 'Marriage never fades. Divorce costs double.' },
    bigFamily: { name: 'Big family', text: 'Twice the babies, cheap to raise. Fewer investments.' },
    loner: { name: 'Loner', text: 'Time gains +20%. Never marries.' },
    lateBloomer: { name: 'Late bloomer', text: 'Starts with 5 seconds. Time gains shrink slower.' },
  };
  const UPBRINGINGS = {
    good: 'Grew up well: time gains +20%.',
    bad: 'Grew up badly: money +30%, time costs +20%.',
    child: 'Still small: prices and expenses start lower.',
  };

  function siblingText(siblings) {
    if (!siblings) return 'An only child inherits everything.';
    return `${siblings === 1 ? 'One sibling makes' : `${siblings} siblings make`} time gains and costs ${siblings * 10}% bigger.`;
  }

  /** `heir` is { firstName, portrait, trait, upbringing, dollars, income, things }, where portrait and things are HTML. */
  function createCard(heir, { money, onPick }) {
    const { name, text } = TRAITS[heir.trait];
    const button = Object.assign(document.createElement('button'), { className: 'heir', onclick: () => onPick(button) });
    button.setAttribute('aria-pressed', 'false');
    const income = heir.income ? `<span>+${money(heir.income)} a pick</span><span class="things">${heir.things}</span>` : '';
    button.innerHTML = `${heir.portrait}
      <span class="about"><b>${heir.firstName} · ${name}</b><span>${text}</span><span>${UPBRINGINGS[heir.upbringing]}</span></span>
      <span class="gets"><b>${money(heir.dollars)}</b>${income}</span>`;
    return button;
  }

  /** `target` is a line to weigh the decision by. `onChoose` gets the chosen child's place in `heirs`. */
  function show({ parentName, heirs, target, money, onChoose }) {
    $('willtitle').textContent = `The will of ${parentName}`;
    $('willrules').textContent = `Pick who you play next. They start alone, with their share and the same expenses. ${siblingText(heirs.length - 1)}`;
    $('willtarget').textContent = target;
    $('playheir').disabled = true;
    $('playheir').textContent = 'Pick a child';
    const cards = heirs.map((heir, index) => createCard(heir, {
      money,
      onPick(picked) {
        for (const card of cards) card.setAttribute('aria-pressed', String(card === picked));
        $('playheir').disabled = false;
        $('playheir').textContent = `Play as ${heir.firstName}`;
        $('playheir').onclick = () => onChoose(index);
      },
    }));
    $('heirs').replaceChildren(...cards);
    $('will').hidden = false;
    $('heirs').scrollTop = 0;
  }

  const hide = () => { $('will').hidden = true; };

  return { show, hide, TRAITS };
})();
