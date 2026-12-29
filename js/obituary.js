/* The obituary text. All names and lines are placeholders until Aurore writes them. */
globalThis.RatRaceObituary = (() => {
  'use strict';

  const NAMES = ['Marguerite Bell', 'Odile Marsh', 'Ines Calloway', 'Ruth Pemberton', 'Thea Lindqvist', 'Dalia Roth', 'Wren Adeyemi', 'Colette Finch', 'Noor Haddad', 'Beatrix Stone', 'Yuki Tanabe', 'Paloma Reyes'];
  const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

  /** The seed picks the name, so the leaderboard shows the same person who died. */
  const nameFor = seed => NAMES[seed % NAMES.length];

  function listSurvivors(family, spouseWord) {
    const survivors = [];
    if (family.spouse) survivors.push('her ' + spouseWord);
    if (family.kid) survivors.push(family.kid === 1 ? 'one kid' : (COUNT[family.kid] ?? family.kid) + ' kids');
    if (family.dog) survivors.push('a dog');
    if (family.cat) survivors.push('a cat');
    return survivors;
  }

  function joinNames(names) {
    return names.length < 3 ? names.join(' and ') : names.slice(0, -1).join(', ') + ', and ' + names.at(-1);
  }

  function obituaryFor(family, spouseWord, estate) {
    const survivors = listSurvivors(family, spouseWord);
    const sum = '$' + Math.abs(estate).toLocaleString('en-US');
    if (!survivors.length) {
      return estate > 0 ? `Survived by no one. Her estate of ${sum} went unclaimed.` : 'Survived by no one.';
    }
    const inheritance = estate > 0 ? 'her estate of ' + sum : estate < 0 ? 'her debts of ' + sum : 'nothing';
    return `Survived by ${joinNames(survivors)}${family.dog || family.cat ? '' : ','} who inherited ${inheritance}.`;
  }

  return { nameFor, obituaryFor };
})();
