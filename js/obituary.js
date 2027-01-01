/* The obituary text. Aurore wrote or approved all of it. Everyone is "they", so a line must be clear when "they" could also be the family. */
globalThis.RatRaceObituary = (() => {
  'use strict';

  const FOUNDER_COUNT = globalThis.RatRaceNames.FOUNDERS.length;
  const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

  function listSurvivors(family, spouseWord) {
    const survivors = [];
    if (family.spouse) survivors.push('their ' + spouseWord);
    if (family.kid) survivors.push(family.kid === 1 ? 'one kid' : (COUNT[family.kid] ?? family.kid) + ' kids');
    if (family.dog) survivors.push('a dog');
    if (family.cat) survivors.push('a cat');
    return survivors;
  }

  function joinNames(names) {
    return names.length < 3 ? names.join(' and ') : names.slice(0, -1).join(', ') + ', and ' + names.at(-1);
  }

  /** Who is left, and with what. */
  function obituaryFor(family, spouseWord, estate) {
    const survivors = listSurvivors(family, spouseWord);
    const sum = '$' + Math.abs(estate).toLocaleString('en-US');
    if (!survivors.length) {
      return estate > 0 ? `Survived by no one. Their estate of ${sum} went unclaimed.` : 'Survived by no one.';
    }
    const inheritance = estate > 0 ? 'their estate of ' + sum : estate < 0 ? 'their debts of ' + sum : 'nothing';
    return `Survived by ${joinNames(survivors)}${family.dog || family.cat ? '' : ','} who inherited ${inheritance}.`;
  }

  // Some lines only make sense if they left somebody, or nobody, behind.
  const hasHeirs = ({ family }) => Boolean(family.spouse || family.kid || family.dog || family.cat);
  const onlyWithHeirs = text => ({ text, fits: hasHeirs });
  const onlyWithFamily = text => ({ text, fits: ({ family }) => Boolean(family.spouse || family.kid) });
  const onlyWithSpouse = text => ({ text, fits: ({ family }) => Boolean(family.spouse) });
  const onlyWithKids = text => ({ text, fits: ({ family }) => family.kid > 0 });
  const onlyWhenAlone = text => ({ text, fits: life => !hasHeirs(life) });

  // The first way of life that is true is used, and the seed picks one of its lines. What each
  // condition can look at is in life.js. Every group must have a line that always fits.
  const WAYS_OF_LIFE = [
    { isTrue: life => life.picks <= 2, lines: [
      'So much potential.',
      'They died so young.',
      onlyWhenAlone('You are the only one that will remember them.'),
      'You are a terrible God.',
      'Which way should they go, now?',
      'Death comes when least expected.',
      'Why now?',
      'Does it hurt?',
      'Remember them.',
    ] },
    { isTrue: life => life.estate >= 30_000, lines: [
      'They escaped the rat race.',
      'They had it all, but at what cost?',
      'Will they ever be happy?',
      'You made them rich, but did you make them happy?',
      'Growth comes from loss.',
      onlyWithKids('Their children will have a better future.'),
      'You are a merciful God.',
    ] },
    { isTrue: life => life.divorces >= 3, lines: [
      'They loved many, but not forever.',
      "They tried their best, but it didn't work out.",
      'Did they really love any of them?',
      'You made them do it.',
      'They died heartbroken.',
      'They were never enough.',
      'Nobody was ever enough.',
    ] },
    { isTrue: life => life.diedRich, lines: [
      onlyWithHeirs('They wanted to leave more behind.'),
      'Money was always a priority.',
      'God giveth, Death taketh away.',
      'Did they choose Death, or did Death choose them?',
      'By now, you should know better.',
      'Why did they choose this end?',
    ] },
    { isTrue: life => life.estate < 0 && life.richest >= 5000, lines: [
      'Once they lived a life of comfort, death was better than poverty.',
      onlyWithHeirs("They didn't care what they left behind."),
      'It hurt to be poor again.',
      'They deserved better, they thought.',
      'They wanted more.',
      'A series of bad decisions left them poor.',
      'Once Death knocked, they no longer cared.',
    ] },
    { isTrue: life => life.family.kid >= 6, lines: [
      'Children were their life.',
      'They tried to give their children everything.',
      "Their children loved them, even if they didn't see them much.",
      'They loved their children with all their heart.',
      'They loved their children more than themselves.',
      'They tried to give their children a better life.',
      'Coming home started being a burden.',
      'They only really wanted three.',
      "They didn't want kids, but ended up with many.",
    ] },
    { isTrue: life => life.seconds < 14, lines: [
      'A life well lived?',
      'They lived as a free soul.',
      'Will they be missed?',
      'Did you make an effort in their name?',
      'Why so soon?',
      'At least you will remember their name, right?',
    ] },
    { isTrue: life => life.estate < 0, lines: [
      'They tried to make it work.',
      'A rat race? More like a mouse trap.',
      'No escape from poverty.',
      'They asked for help but got none.',
      'Their estate was a mockery of the word.',
      'If only someone cared enough to teach them.',
      'They needed more than they had.',
      'All they wanted was to be happy.',
      'They dreamed of a bigger house.',
      onlyWithHeirs("They wanted their family's future to be better."),
      'Did you want better things for them?',
    ] },
    { isTrue: life => life.ringsRefused >= 2 && !life.weddings, lines: [
      "They didn't believe in love.",
      onlyWithHeirs("They wanted to give their family a good life, but couldn't."),
      "Why didn't they choose love?",
      'They chose money.',
      'They will not be remembered.',
    ] },
    { isTrue: life => life.investments >= 6, lines: [
      'It seemed like they grew money on trees.',
      onlyWithFamily('Investments allowed them more time with their family.'),
      'They wanted comfort.',
      'They owned a farm, they lived in comfort.',
      'Why work when money can work for you?',
      'A golden goose is all they needed.',
    ] },
    { isTrue: life => life.divorces && !life.family.spouse, lines: [
      'The divorce left them broken.',
      'Their heart never found its true harbor.',
      'They always planned to remarry.',
      'Their ex came to the Funeral.',
    ] },
    { isTrue: life => life.tookTime >= 8 && life.tookTime > 4 * life.tookMoney, lines: [
      'They chose themselves over work.',
      onlyWithFamily('Their family was grateful for their presence.'),
      'Their life was more important than their career.',
      'The only way to win is to not play.',
      'Did you choose not to play?',
    ] },
    { isTrue: life => life.tookMoney >= 8 && life.tookMoney > life.tookTime, lines: [
      'A life of desire.',
      'Work came first.',
      onlyWithSpouse('Their spouse barely knew them.'),
    ] },
    { isTrue: ({ family }) => !family.spouse && !family.kid && family.dog + family.cat === 1, lines: [
      'Their pet found a new home.',
      'Their pet never found a new home.',
    ] },
    { isTrue: life => life.family.spouse && life.family.kid, lines: [
      'They were home for dinner twice.',
      'Their family missed them more when they were alive.',
    ] },
    { isTrue: life => life.estate >= 5000, lines: [
      "Money didn't make them happy.",
      onlyWithKids('Their kids will be comfortable.'),
    ] },
    { isTrue: () => true, lines: [
      'A life unspectacular.',
      'They will be missed by some, forgotten by others.',
      'Nobody noticed them until they were gone.',
      'Why did they feel so mediocre?',
      'A day at work or a day at home, it was all the same.',
    ] },
  ];

  /** One line about how they lived. `life` comes from life.js. */
  function lifeLine(life, seed) {
    const { lines } = WAYS_OF_LIFE.find(({ isTrue }) => isTrue(life));
    const fitting = lines.filter(line => line.fits?.(life) ?? true).map(line => line.text ?? line);
    // The remainder already picks the founder's name, so the rest of the seed picks the line. Otherwise each name would keep getting the same one.
    return fitting[Math.floor(seed / FOUNDER_COUNT) % fitting.length];
  }

  const allLines = () => WAYS_OF_LIFE.flatMap(({ lines }) => lines.map(line => line.text ?? line));

  return { obituaryFor, lifeLine, allLines };
})();
