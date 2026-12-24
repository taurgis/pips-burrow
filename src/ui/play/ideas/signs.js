/** @file Pip's words for the name signs (docs/onboarding.md section 5). */

import { familyOfLetter, lettersOf, readLevel } from '../../../shared/hill.js';

/** The family of everybody in these spots when they are all of one, else null. The mouse fits in any.
 * @param {string} letters @param {number[]} spots @param {number[]} state */
function familyIn(letters, spots, state) {
  const found = new Set(spots.map((spot) => letters[state[spot]]).filter((letter) => letter !== '*')
    .map((letter) => familyOfLetter(letter)));
  return found.size === 1 ? [...found][0] : null;
}

/** @type {import('./index.js').CoachIdea} */
export const signs = {
  name: 'signs',
  uses: (level) => !!level.signs && /[^.]/.test(level.signs),
  messages: {
    nl: {
      say: 'Op het bordje staat wie er woont.',
      win: 'Net als op het bordje!',
      other: 'Kijk, het bordje zegt een ander.',
    },
    en: {
      say: 'The sign shows who lives there.',
      win: 'Just like on the sign!',
      other: 'Look, the sign shows somebody else.',
    },
    de: {
      say: 'Auf dem Schild steht, wer hier wohnt.',
      win: 'Genau wie auf dem Schild!',
      other: 'Schau, das Schild zeigt jemand anderen.',
    },
    fr: {
      say: 'Le panneau dit qui habite là.',
      win: 'Comme sur le panneau !',
      other: 'Regarde, le panneau montre quelqu’un d’autre.',
    },
    es: {
      say: 'El cartel dice quién vive aquí.',
      win: '¡Igual que en el cartel!',
      other: 'Mira, el cartel muestra a otro.',
    },
    pt: { say: 'A placa mostra quem mora ali.', win: 'Igual à placa!', other: 'Olhe, a placa mostra outro bicho.' },
    it: {
      say: 'Il cartello dice chi abita qui.',
      win: 'Proprio come sul cartello!',
      other: 'Guarda, il cartello mostra un altro.',
    },
    pl: {
      say: 'Tabliczka pokazuje, kto tu mieszka.',
      win: 'Tak jak na tabliczce!',
      other: 'Zobacz, tabliczka pokazuje kogoś innego.',
    },
    tr: {
      say: 'Tabelada burada kimin oturduğu yazar.',
      win: 'Tam tabeladaki gibi!',
      other: 'Bak, tabela başkasını gösteriyor.',
    },
    id: {
      say: 'Papan menunjukkan penghuninya.',
      win: 'Persis seperti di papan!',
      other: 'Lihat, papannya menunjuk yang lain.',
    },
    ru: {
      say: 'Табличка показывает, кто тут живёт.',
      win: 'Всё как на табличке!',
      other: 'Смотри, на табличке кто-то другой.',
    },
    ar: { say: 'اللافتة تبيّن من يسكن هنا.', win: 'تمامًا كما في اللافتة!', other: 'انظر، اللافتة تُظهر غيرهم.' },
    hi: {
      say: 'तख़्ती बताती है, कौन रहता है।',
      win: 'बिल्कुल तख़्ती जैसा!',
      other: 'देखो, तख़्ती किसी और को दिखाती है।',
    },
    'zh-Hans': { say: '牌子上画着谁住在这里。', win: '和牌子上一模一样！', other: '看，牌子上画的是别人。' },
    ja: { say: 'ふだに すむ こが かいてあるよ。', win: 'ふだの とおり！', other: 'みて、ふだは ちがう こだよ。' },
    ko: { say: '팻말에 누가 사는지 있어.', win: '팻말이랑 똑같아!', other: '봐, 팻말에는 다른 친구야.' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // a family has come together where the sign shows another one
  turned(turn, level) {
    const letters = lettersOf(level);
    const elsewhere = readLevel(level).homes.some(({ spots, sign }) => {
      if (!sign) return false;
      const now = familyIn(letters, spots, turn.state.spots);
      return !!now && now !== sign && familyIn(letters, spots, turn.before.spots) !== now;
    });
    return elsewhere ? { key: 'other' } : null;
  },
  waiting: () => ({ key: 'say' }),
};
