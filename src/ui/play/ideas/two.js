/**
 * @file Pip's words for two outside (docs/onboarding.md section 5): who of the two goes in, and
 * what to do when only the squirrel is still in the hill.
 */

import { familyOfLetter, FRIEND, MOUSE, BADGER, lettersOf, PIP, readLevel } from '../../../shared/hill.js';

/**
 * Whether only the squirrel is in the way: every home is full of one family but its own, and that
 * one would be without it. Where the level asks something else of a home, nothing is said.
 * @param {import('../../../contracts.js').Level} level @param {number[]} spots who stands where
 */
function onlyFriend(level, spots) {
  if (level.mixed || level.photos || level.nests || level.bed) return false;
  const letters = lettersOf(level);
  const oneFamily = (/** @type {string[]} */ row) => {
    const families = new Set(row.filter((letter) => letter !== MOUSE && letter !== BADGER).map(familyOfLetter));
    return families.size <= 1 && !families.has(null);
  };
  let found = false;
  return readLevel(level).homes.every(({ spots: home }) => {
    const row = home.map((spot) => letters[spots[spot]]);
    if (oneFamily(row)) return true;
    if (found || !row.includes(FRIEND)) return false;
    found = true;
    return oneFamily(row.filter((letter) => letter !== FRIEND));
  }) && found;
}

/** @type {import('./index.js').CoachIdea} */
export const two = {
  name: 'two',
  uses: (level) => (level.out ?? PIP).length > 1 && !level.queue,
  messages: {
    nl: {
      say: 'Wie van ons gaat erin?',
      win: 'Allebei weer buiten!',
      tap: 'Tik op wie erin gaat.',
      squirrelInside: 'De eekhoorn zit nog binnen!',
      help: 'Die met de ring, hierheen!',
    },
    en: {
      say: 'Which of us goes in?',
      win: 'Both of us out again!',
      tap: 'Tap whoever should go in.',
      squirrelInside: 'The squirrel is still inside!',
      help: 'The one with the ring, this way!',
    },
    de: {
      say: 'Wer von uns geht rein?',
      win: 'Beide wieder draußen!',
      tap: 'Tipp an, wer reingehen soll.',
      squirrelInside: 'Das Eichhörnchen ist noch drin!',
      help: 'Der mit dem Ring, hierher!',
    },
    fr: {
      say: 'Lequel de nous deux entre ?',
      win: 'Tous les deux dehors !',
      tap: 'Touche celui qui doit entrer.',
      squirrelInside: 'L’écureuil est encore dedans !',
      help: 'Celui avec l’anneau, par ici !',
    },
    es: {
      say: '¿Quién de los dos entra?',
      win: '¡Los dos fuera otra vez!',
      tap: 'Toca al que deba entrar.',
      squirrelInside: '¡La ardilla sigue dentro!',
      help: '¡El del aro, por aquí!',
    },
    pt: {
      say: 'Qual de nós dois entra?',
      win: 'Os dois para fora de novo!',
      tap: 'Toque em quem vai entrar.',
      squirrelInside: 'O esquilo ainda está dentro!',
      help: 'O do anel, por aqui!',
    },
    it: {
      say: 'Chi di noi due entra?',
      win: 'Di nuovo fuori tutti e due!',
      tap: 'Tocca chi deve entrare.',
      squirrelInside: 'Lo scoiattolo è ancora dentro!',
      help: 'Quello col cerchio, di qua!',
    },
    pl: {
      say: 'Który z nas wchodzi?',
      win: 'Obaj znów na zewnątrz!',
      tap: 'Stuknij, kto ma wejść.',
      squirrelInside: 'Wiewiórka wciąż jest w środku!',
      help: 'Ten z kółkiem, tędy!',
    },
    tr: {
      say: 'Hangimiz içeri girsin?',
      win: 'İkimiz de yine dışarıda!',
      tap: 'Girecek olana dokun.',
      squirrelInside: 'Sincap hâlâ içeride!',
      help: 'Halkalı olan, bu tarafa!',
    },
    id: {
      say: 'Siapa di antara kami masuk?',
      win: 'Dua-duanya keluar lagi!',
      tap: 'Ketuk yang harus masuk.',
      squirrelInside: 'Tupai masih di dalam!',
      help: 'Yang ada lingkaran, ke sini!',
    },
    ru: {
      say: 'Кто из нас пойдёт?',
      win: 'Оба снова снаружи!',
      tap: 'Нажми на того, кто войдёт.',
      squirrelInside: 'А белка ещё внутри!',
      help: 'Того, что с кольцом, сюда!',
    },
    ar: {
      say: 'من منّا يدخل؟',
      win: 'خرج الاثنان من جديد!',
      tap: 'المس من تريده أن يدخل.',
      squirrelInside: 'السنجاب ما زال في الداخل!',
      help: 'صاحب الحلقة، من هنا!',
    },
    hi: {
      say: 'हममें से कौन अंदर जाए?',
      win: 'दोनों फिर बाहर!',
      tap: 'जो अंदर जाए, उसे छुओ।',
      squirrelInside: 'गिलहरी अभी अंदर है!',
      help: 'घेरे वाला, इधर से!',
    },
    'zh-Hans': {
      say: '我们俩谁进去？',
      win: '两个又都出来啦！',
      tap: '点一下要进去的那个。',
      squirrelInside: '松鼠还在里面呢！',
      help: '带圈的那个，走这边！',
    },
    ja: {
      say: 'どっちが はいる？',
      win: 'ふたりとも また そとだ！',
      tap: 'はいる こを タップしてね。',
      squirrelInside: 'りすが まだ なかだよ！',
      help: 'わっかの こを こっちへ！',
    },
    ko: {
      say: '우리 중 누가 들어갈까?',
      win: '둘 다 다시 나왔어!',
      tap: '들어갈 친구를 눌러.',
      squirrelInside: '다람쥐가 아직 안에 있어!',
      help: '동그라미 친구, 이쪽으로!',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  turned: (turn, level) => (onlyFriend(level, turn.state.spots) ? { key: 'squirrelInside' } : null),
  help: (help) => ('step' in help && help.step === 1 ? { key: 'help' } : null),
  // The hand shows that the other one can be tapped too.
  waiting: () => ({ key: 'tap', hand: { who: 1 } }),
};
