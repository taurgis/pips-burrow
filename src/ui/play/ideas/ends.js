/** @file Pip's words for one way (docs/onboarding.md section 5): a tunnel with one end closed. */
import { readLevel } from '../../../shared/hill.js';

/** @type {import('./index.js').CoachIdea} */
export const ends = {
  name: 'ends',
  uses: (level) => Boolean(level.ends?.some(Boolean)),
  messages: {
    nl: {
      say: 'Hier kan je maar aan één kant in.',
      win: 'Rondje gemaakt!',
      waiting: 'Bij rood kan je er niet in.',
      out: 'Eruit mag daar wel!',
    },
    en: {
      say: 'Only one way in here.',
      win: 'Round we went!',
      waiting: 'No way in at the red sign.',
      out: 'Coming out there is fine!',
    },
    de: {
      say: 'Hier geht es nur einseitig rein.',
      win: 'Einmal rundherum!',
      waiting: 'Bei Rot kommt man nicht rein.',
      out: 'Raus darf man da aber!',
    },
    fr: {
      say: 'Ici, une seule entrée.',
      win: 'Le tour est fait !',
      waiting: 'Au rouge, on n’entre pas.',
      out: 'Mais on peut sortir par là !',
    },
    es: {
      say: 'Aquí solo se entra por un lado.',
      win: '¡Vuelta completa!',
      waiting: 'Por el rojo no se entra.',
      out: '¡Pero salir por ahí sí vale!',
    },
    pt: {
      say: 'Aqui só se entra por um lado.',
      win: 'Volta completa!',
      waiting: 'No vermelho não dá para entrar.',
      out: 'Mas sair por ali pode!',
    },
    it: {
      say: 'Qui si entra da un lato solo.',
      win: 'Giro completo!',
      waiting: 'Dal rosso non si entra.',
      out: 'Però uscire di lì si può!',
    },
    pl: {
      say: 'Tu wchodzi się tylko z jednej.',
      win: 'Zrobione kółko!',
      waiting: 'Przy czerwonym nie ma wejścia.',
      out: 'Ale wyjść tamtędy wolno!',
    },
    tr: {
      say: 'Burada tek taraftan girilir.',
      win: 'Turu tamamladık!',
      waiting: 'Kırmızı taraftan girilmez.',
      out: 'Ama oradan çıkmak serbest!',
    },
    id: {
      say: 'Di sini masuk dari satu sisi.',
      win: 'Satu putaran penuh!',
      waiting: 'Di tanda merah tidak bisa masuk.',
      out: 'Tapi keluar dari situ boleh!',
    },
    ru: {
      say: 'Сюда вход только с одной стороны.',
      win: 'Вот это кружок!',
      waiting: 'Где красный знак, входа нет.',
      out: 'А выйти там можно!',
    },
    ar: {
      say: 'هنا مدخل من جهة واحدة.',
      win: 'دورة كاملة!',
      waiting: 'لا دخول عند العلامة الحمراء.',
      out: 'لكن الخروج من هناك مسموح!',
    },
    hi: {
      say: 'यहाँ बस एक तरफ़ से अंदर।',
      win: 'पूरा चक्कर हो गया!',
      waiting: 'लाल निशान से अंदर नहीं।',
      out: 'पर वहाँ से निकल सकते हैं!',
    },
    'zh-Hans': { say: '这里只能从一头进。', win: '转了一圈！', waiting: '红牌那头进不去。', out: '从那头出来倒可以！' },
    ja: { say: 'ここは かたほうからしか はいれない。', win: 'ぐるっと いっしゅう！', waiting: 'あかい ほうからは はいれないよ。', out: 'でるのは いいんだよ！' },
    ko: { say: '여긴 한쪽으로만 들어가.', win: '한 바퀴 돌았어!', waiting: '빨간 표시로는 못 들어가.', out: '거기로 나오는 건 괜찮아!' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  waiting: () => ({ key: 'waiting' }),
  /** Somebody has just come out at a closed end: that is allowed, and worth seeing. */
  turned(turn, level) {
    const { open } = readLevel(level).ways[turn.push.way];
    return open[1 - turn.push.side] ? null : { key: 'out' };
  },
};
