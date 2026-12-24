/**
 * @file Pip's words for the little ones (docs/design.md section 4, docs/onboarding.md section 5):
 * the middle place of a tunnel is a nest, and the little one of the family belongs in it.
 */

import { familyOfLetter, lettersOf, readLevel } from '../../../shared/hill.js';

/** @typedef {import('./index.js').CoachIdea} CoachIdea */

/** @type {CoachIdea} */
export const nests = {
  name: 'nests',
  uses: (level) => !!level.nests,
  messages: {
    nl: {
      say: 'Het kleintje slaapt in het nest.',
      win: 'Slaap lekker, kleintje.',
      peek: 'Dan komt het kleintje eruit.',
      inNest: 'Het kleintje zit in het nest!',
      middle: 'In het midden hoort het kleintje.',
    },
    en: {
      say: 'The little one sleeps in the nest.',
      win: 'Sleep well, little one.',
      peek: 'Then the little one comes out.',
      inNest: 'The little one is in the nest!',
      middle: 'The little one belongs in the middle.',
    },
    de: {
      say: 'Das Kleine schläft im Nest.',
      win: 'Schlaf gut, Kleines.',
      peek: 'Dann kommt das Kleine raus.',
      inNest: 'Das Kleine ist im Nest!',
      middle: 'In die Mitte gehört das Kleine.',
    },
    fr: {
      say: 'Le petit dort dans le nid.',
      win: 'Dors bien, petit.',
      peek: 'Alors le petit sort.',
      inNest: 'Le petit est dans le nid !',
      middle: 'La place du petit : au milieu.',
    },
    es: {
      say: 'El pequeño duerme en el nido.',
      win: 'Que duermas bien, pequeño.',
      peek: 'Entonces sale el pequeño.',
      inNest: '¡El pequeño está en el nido!',
      middle: 'En el medio va el pequeño.',
    },
    pt: {
      say: 'O filhote dorme no ninho.',
      win: 'Durma bem, filhote.',
      peek: 'Aí sai o filhote.',
      inNest: 'O filhote está no ninho!',
      middle: 'O lugar do filhote é no meio.',
    },
    it: {
      say: 'Il piccolo dorme nel nido.',
      win: 'Sogni d’oro, piccolo.',
      peek: 'Allora esce il piccolo.',
      inNest: 'Il piccolo è nel nido!',
      middle: 'In mezzo ci va il piccolo.',
    },
    pl: {
      say: 'Maluch śpi w gniazdku.',
      win: 'Śpij dobrze, maluchu.',
      peek: 'Wtedy wyjdzie maluch.',
      inNest: 'Maluch jest w gniazdku!',
      middle: 'Miejsce malucha jest w środku.',
    },
    tr: {
      say: 'Yavru yuvada uyur.',
      win: 'İyi uykular, yavrucuk.',
      peek: 'O zaman yavru çıkar.',
      inNest: 'Yavru yuvada!',
      middle: 'Ortadaki yer yavrunundur.',
    },
    id: {
      say: 'Si kecil tidur di sarang.',
      win: 'Tidur nyenyak, si kecil.',
      peek: 'Nanti si kecil yang keluar.',
      inNest: 'Si kecil ada di sarang!',
      middle: 'Tempat si kecil di tengah.',
    },
    ru: {
      say: 'Малыш спит в гнёздышке.',
      win: 'Спи крепко, малыш.',
      peek: 'Тогда выйдет малыш.',
      inNest: 'Малыш в гнёздышке!',
      middle: 'Малышу место посередине.',
    },
    ar: {
      say: 'الصغير ينام في العش.',
      win: 'نوم هنيء يا صغير.',
      peek: 'عندها يخرج الصغير.',
      inNest: 'الصغير في العش!',
      middle: 'مكان الصغير في الوسط.',
    },
    hi: {
      say: 'नन्हा घोंसले में सोता है।',
      win: 'मीठी नींद, नन्हे।',
      peek: 'तब नन्हा निकलेगा।',
      inNest: 'नन्हा घोंसले में है!',
      middle: 'बीच में नन्हे की जगह है।',
    },
    'zh-Hans': { say: '小宝宝睡在窝里。', win: '好好睡吧，小宝宝。', peek: '这样出来的是小宝宝。', inNest: '小宝宝进窝啦！', middle: '中间是小宝宝的位置。' },
    ja: {
      say: 'あかちゃんは すで ねんね。',
      win: 'ゆっくり おやすみ。',
      peek: 'あかちゃんが でてくるよ。',
      inNest: 'あかちゃんが すに はいった！',
      middle: 'まんなかは あかちゃんの ばしょ。',
    },
    ko: {
      say: '아기는 둥지에서 자.',
      win: '아기야, 잘 자.',
      peek: '그럼 아기가 나와.',
      inNest: '아기가 둥지에 들어갔어!',
      middle: '가운데는 아기 자리야.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  held: (peek, level, crew) => (peek.ok && crew[peek.popped].little ? { key: 'peek' } : null),

  turned(turn, level, crew) {
    // A home that closes has the common words: everybody of that family is together.
    if (turn.closed.length) return null;
    const letters = lettersOf(level);
    const family = (/** @type {number} */ id) => familyOfLetter(letters[id]);
    let middle = false;
    for (const { spots } of readLevel(level).homes) {
      const [now, before] = [turn.state.spots, turn.before.spots];
      if (spots.every((spot) => now[spot] === before[spot])) continue;
      const at = spots[spots.length >> 1];
      const here = now[at];
      if (crew[here].little && now[at] !== before[at]
        && spots.some((spot) => spot !== at && family(now[spot]) === family(here))) return { key: 'inNest' };
      // One family, and a grown-up where its little one belongs.
      if (!crew[here].little && family(here) && spots.every((spot) => family(now[spot]) === family(here))) middle = true;
    }
    return middle ? { key: 'middle' } : null;
  },
};
