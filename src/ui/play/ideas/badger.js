/** @file Pip's words for the badger (docs/onboarding.md section 5): he moves along and never comes out. */

/** @type {import('./index.js').CoachIdea} */
export const badger = {
  name: 'badger',
  uses: (level) => level.rows.join('').includes('#'),
  messages: {
    nl: {
      say: 'Das past niet door het gat.',
      win: 'Das zit lekker.',
      waiting: 'Das blijft binnen. Schuiven kan hij wel.',
      held: 'Das past niet door het gat.',
      along: 'Schuiven kan Das wel.',
    },
    en: {
      say: 'Badger doesn’t fit through the hole.',
      win: 'Badger is comfy.',
      waiting: 'Badger stays in. He can shuffle along.',
      held: 'Badger doesn’t fit through the hole.',
      along: 'Badger can still shuffle along.',
    },
    de: {
      say: 'Der Dachs passt nicht durchs Loch.',
      win: 'Der Dachs sitzt gemütlich.',
      waiting: 'Der Dachs bleibt drin. Rutschen geht.',
      held: 'Der Dachs passt nicht durchs Loch.',
      along: 'Rutschen kann der Dachs schon.',
    },
    fr: {
      say: 'Le blaireau ne passe pas le trou.',
      win: 'Le blaireau est bien installé.',
      waiting: 'Le blaireau reste dedans. Il peut glisser.',
      held: 'Le blaireau ne passe pas le trou.',
      along: 'Le blaireau peut quand même glisser.',
    },
    es: {
      say: 'El tejón no cabe por el agujero.',
      win: 'El tejón está muy a gusto.',
      waiting: 'El tejón se queda dentro. Puede deslizarse.',
      held: 'El tejón no cabe por el agujero.',
      along: 'El tejón sí puede deslizarse.',
    },
    pt: {
      say: 'O texugo não passa pelo buraco.',
      win: 'O texugo está bem acomodado.',
      waiting: 'O texugo fica dentro. Mas pode deslizar.',
      held: 'O texugo não passa pelo buraco.',
      along: 'Deslizar o texugo consegue.',
    },
    it: {
      say: 'Il tasso non passa dal buco.',
      win: 'Il tasso sta comodo.',
      waiting: 'Il tasso resta dentro. Può scivolare.',
      held: 'Il tasso non passa dal buco.',
      along: 'Scivolare però il tasso può.',
    },
    pl: {
      say: 'Borsuk nie mieści się w otworze.',
      win: 'Borsukowi jest wygodnie.',
      waiting: 'Borsuk zostaje w środku. Może się przesuwać.',
      held: 'Borsuk nie mieści się w otworze.',
      along: 'Przesuwać się borsuk potrafi.',
    },
    tr: {
      say: 'Porsuk delikten geçemiyor.',
      win: 'Porsuğun keyfi yerinde.',
      waiting: 'Porsuk içeride kalır. Kayabilir ama.',
      held: 'Porsuk delikten geçemiyor.',
      along: 'Porsuk yine de kayabiliyor.',
    },
    id: {
      say: 'Luak tidak muat lewat lubang.',
      win: 'Luak merasa nyaman.',
      waiting: 'Luak tetap di dalam. Tapi bisa bergeser.',
      held: 'Luak tidak muat lewat lubang.',
      along: 'Luak masih bisa bergeser.',
    },
    ru: {
      say: 'Барсук не пролезает в дыру.',
      win: 'Барсуку уютно.',
      waiting: 'Барсук сидит внутри. Но двигаться может.',
      held: 'Барсук не пролезает в дыру.',
      along: 'А подвинуться барсук может.',
    },
    ar: {
      say: 'الغرير لا يمرّ من الفتحة.',
      win: 'الغرير مرتاح.',
      waiting: 'الغرير يبقى في الداخل. لكنه يتزحزح.',
      held: 'الغرير لا يمرّ من الفتحة.',
      along: 'لكن الغرير يستطيع أن يتزحزح.',
    },
    hi: {
      say: 'बिज्जू छेद से नहीं निकल पाता।',
      win: 'बिज्जू आराम से है।',
      waiting: 'बिज्जू अंदर रहता है। पर खिसक सकता है।',
      held: 'बिज्जू छेद से नहीं निकल पाता।',
      along: 'खिसक तो बिज्जू सकता है।',
    },
    'zh-Hans': { say: '獾钻不过洞口。', win: '獾待得真舒服。', waiting: '獾出不来，不过能往前挪。', held: '獾钻不过洞口。', along: '挪一挪，獾还是行的。' },
    ja: {
      say: 'あなぐまは あなを とおれないよ。',
      win: 'あなぐまは ごきげん。',
      waiting: 'あなぐまは でないよ。ずれるだけ。',
      held: 'あなぐまは あなを とおれないよ。',
      along: 'ずれることは できるんだ。',
    },
    ko: {
      say: '오소리는 구멍을 못 지나가.',
      win: '오소리가 편안해.',
      waiting: '오소리는 안에 있어. 밀려갈 수는 있어.',
      held: '오소리는 구멍을 못 지나가.',
      along: '그래도 옆으로 밀려갈 수는 있어.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  waiting: () => ({ key: 'waiting' }),
  /** A finger rests where he would have to come out. */
  held: (peek) => (!peek.ok && peek.why === 'badger' ? { key: 'held' } : null),
  /** The row has taken him one place on. */
  turned(turn, level, crew) {
    const along = turn.line.some((spot) => crew[turn.before.spots[spot]].animal === 'badger');
    return along ? { key: 'along' } : null;
  },
};
