/** @file Pip's words for short and long: tunnels that are not all as long (docs/onboarding.md section 5).
 *  The board needs nothing of its own for it: a shorter tunnel is simply drawn shorter. */

/** @type {import('./index.js').CoachIdea} */
export const uneven = {
  name: 'uneven',
  uses: (level) => new Set(level.rows.map((row) => row.replaceAll('.', '').length)).size > 1,
  messages: {
    nl: { say: 'De ene familie is groter.', win: 'Past precies!' },
    en: { say: 'Some families are bigger.', win: 'A perfect fit!' },
    de: { say: 'Manche Familien sind größer.', win: 'Passt genau!' },
    fr: { say: 'Certaines familles sont plus grandes.', win: 'Juste la bonne taille !' },
    es: { say: 'Unas familias son más grandes.', win: '¡Caben justo!' },
    pt: { say: 'Umas famílias são maiores.', win: 'Coube certinho!' },
    it: { say: 'Certe famiglie sono più grandi.', win: 'Ci stanno a pennello!' },
    pl: { say: 'Niektóre rodziny są większe.', win: 'Pasuje w sam raz!' },
    tr: { say: 'Bazı aileler daha kalabalık.', win: 'Tam sığdı!' },
    id: { say: 'Ada keluarga yang lebih besar.', win: 'Pas sekali!' },
    ru: { say: 'Некоторые семьи больше.', win: 'Как раз поместились!' },
    ar: { say: 'بعض العائلات أكبر.', win: 'على المقاس تمامًا!' },
    hi: { say: 'कुछ परिवार बड़े होते हैं।', win: 'एकदम ठीक बैठे!' },
    'zh-Hans': { say: '有的家人口多一些。', win: '刚刚好！' },
    ja: { say: 'おおきい かぞくも いるよ。', win: 'ぴったり！' },
    ko: { say: '식구가 더 많은 가족도 있어.', win: '딱 맞아!' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
};
