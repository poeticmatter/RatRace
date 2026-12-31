/* The obituary text. Aurore wrote or approved all of it. */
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

  // Some lines only make sense if she left somebody, or nobody, behind.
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
      'She died so young.',
      onlyWhenAlone('You are the only one that will remember her.'),
      'You are a terrible God.',
      'Which way should she go, now?',
      'Death comes when least expected.',
      'Why now?',
      'Does it hurt?',
      'Remember her.',
    ] },
    { isTrue: life => life.estate >= 30_000, lines: [
      'She escaped the rat race.',
      'She had it all, but at what cost?',
      'Will she ever be happy?',
      'You made her rich, but did you make her happy?',
      'Growth comes from loss.',
      onlyWithKids('Her children will have a better future.'),
      'You are a merciful God.',
    ] },
    { isTrue: life => life.divorces >= 3, lines: [
      'She loved many, but not forever.',
      "She tried her best, but it didn't work out.",
      'Did she really love them?',
      'You made her do it.',
      'She died heartbroken.',
      'She was never enough.',
      'They were never enough.',
    ] },
    { isTrue: life => life.diedRich, lines: [
      onlyWithHeirs('She wanted to leave them more.'),
      'Money was always a priority.',
      'God giveth, Death taketh away.',
      'Did she choose Death, or did Death choose her?',
      'By now, you should know better.',
      'Why did she choose this end?',
    ] },
    { isTrue: life => life.estate < 0 && life.richest >= 5000, lines: [
      'Once she lived a life of comfort, death was better than poverty.',
      onlyWithHeirs("She didn't care what she left them."),
      'It hurt to be poor again.',
      'She deserved better, she thought.',
      'She wanted more.',
      'A series of bad decisions left her poor.',
      'Once Death knocked, she no longer cared.',
    ] },
    { isTrue: life => life.family.kid >= 6, lines: [
      'Children were her life.',
      'She tried to give her children everything.',
      "They loved her, even if they didn't see her much.",
      'She loved them with all her heart.',
      'She loved them more than herself.',
      'She tried to give them a better life.',
      'Coming home started being a burden.',
      'She only really wanted three.',
      "She didn't want kids, but ended up with many.",
    ] },
    { isTrue: life => life.seconds < 14, lines: [
      'A life well lived?',
      'She lived as a free soul.',
      'Will she be missed?',
      'Did you make an effort in her name?',
      'Why so soon?',
      'At least you will remember her name, right?',
    ] },
    { isTrue: life => life.estate < 0, lines: [
      'She tried to make it work.',
      'A rat race? More like a mouse trap.',
      'No escape from poverty.',
      'She asked for help but got none.',
      'Her estate was a mockery of the word.',
      'If only someone cared enough to teach her.',
      'She needed more than she had.',
      'All she wanted was to be happy.',
      'She dreamed of a bigger house.',
      onlyWithHeirs('She wanted their future to be better.'),
      'Did you want better things for her?',
    ] },
    { isTrue: life => life.ringsRefused >= 2 && !life.weddings, lines: [
      "She didn't believe in love.",
      onlyWithHeirs("She wanted to give them a good life, but couldn't."),
      "Why didn't she choose love?",
      'She chose money.',
      'She will not be remembered.',
    ] },
    { isTrue: life => life.investments >= 6, lines: [
      'It seemed like she grew money on trees.',
      onlyWithFamily('Investments allowed her more time with her family.'),
      'She wanted comfort.',
      'She owned a farm, she lived in comfort.',
      'Why work when money can work for you?',
      'A golden goose is all she needed.',
    ] },
    { isTrue: life => life.divorces && !life.family.spouse, lines: [
      'The divorce left her broken.',
      'Her heart never found its true harbor.',
      'She always planned to remarry.',
      'Her ex came to the Funeral.',
    ] },
    { isTrue: life => life.tookTime >= 8 && life.tookTime > 4 * life.tookMoney, lines: [
      'She chose herself over work.',
      onlyWithFamily('Her family was grateful for her presence.'),
      'Her life was more important than her career.',
      'The only way to win is to not play.',
      'Did you choose not to play?',
    ] },
    { isTrue: life => life.tookMoney >= 8 && life.tookMoney > life.tookTime, lines: [
      'A life of desire.',
      'Work came first.',
      onlyWithSpouse('Her spouse barely knew her.'),
    ] },
    { isTrue: ({ family }) => !family.spouse && !family.kid && family.dog + family.cat === 1, lines: [
      'Her pet found a new home.',
      'Her pet never found a new home.',
    ] },
    { isTrue: life => life.family.spouse && life.family.kid, lines: [
      'She was home for dinner twice.',
      'They missed her more when she was alive.',
    ] },
    { isTrue: life => life.estate >= 5000, lines: [
      "Money didn't make her happy.",
      onlyWithKids('Her kids will be comfortable.'),
    ] },
    { isTrue: () => true, lines: [
      'A life unspectacular.',
      'She will be missed by some, forgotten by others.',
      'Nobody noticed her until she was gone.',
      'Why did she feel so mediocre?',
      'A day at work or a day at home, it was all the same.',
    ] },
  ];

  /** One line about how she lived. `life` comes from life.js. */
  function lifeLine(life, seed) {
    const { lines } = WAYS_OF_LIFE.find(({ isTrue }) => isTrue(life));
    const fitting = lines.filter(line => line.fits?.(life) ?? true).map(line => line.text ?? line);
    // The remainder already picks her name, so the rest of the seed picks the line. Otherwise each name would keep getting the same one.
    return fitting[Math.floor(seed / NAMES.length) % fitting.length];
  }

  return { nameFor, obituaryFor, lifeLine };
})();
