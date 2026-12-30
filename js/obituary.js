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

  // The first line whose condition is true is used, so the rarest come first. Lines are placeholders
  // until Aurore writes them. What each condition can look at is in life.js.
  const LIFE_LINES = [
    [life => life.picks <= 2, 'She was still making up her mind.'],
    [life => life.divorces >= 3, 'She believed in true love every single time.'],
    [life => life.diedRich, 'Her last decision was also her best paid.'],
    [life => life.estate < 0 && life.richest >= 5000, 'She never got used to having less.'],
    [life => life.family.kid >= 6, 'She knew most of their names.'],
    [life => life.seconds < 14, 'It all went very quickly.'],
    [life => life.estate < 0, 'She lived as if someone else would pay.'],
    [life => life.ringsRefused >= 2 && !life.weddings, 'She was asked. She was busy.'],
    [life => life.investments >= 6, 'Her money worked even harder than she did.'],
    [life => life.divorces && !life.family.spouse, 'The lawyers sent flowers.'],
    [life => life.tookTime >= 8 && life.tookTime > 4 * life.tookMoney, 'She always had time. It was all she had.'],
    [life => life.tookMoney >= 8 && life.tookMoney > life.tookTime, 'She never missed a call from the office.'],
    [life => !life.family.spouse && !life.family.kid && (life.family.dog || life.family.cat), 'It has not noticed yet.'],
    [life => life.family.spouse && life.family.kid, 'She was home for dinner twice.'],
    [life => life.estate >= 5000, 'Her desk was cleared within the hour.'],
  ];
  const ORDINARY_LINES = ['She meant to call back.', 'Her password has been reset.', 'She had eleven days of leave left.', 'There was cake in the break room.'];

  /** One line about how she lived. `life` comes from life.js. */
  function lifeLine(life, seed) {
    const fitting = LIFE_LINES.find(([isTrue]) => isTrue(life));
    return fitting ? fitting[1] : ORDINARY_LINES[seed % ORDINARY_LINES.length];
  }

  return { nameFor, obituaryFor, lifeLine };
})();
