/**
 * @file Pip's words for the queue (docs/onboarding.md section 5): take turns, the front one goes in,
 * and whoever comes out joins the back. "One at a time!" for the second in line is the play screen's
 * own line (`play.queue`).
 */

/** @type {import('./index.js').CoachIdea} */
export const queue = {
  name: 'queue',
  uses: (level) => Boolean(level.queue),
  messages: {
    nl: {
      say: 'Netjes op je beurt!',
      win: 'Iedereen is aan de beurt geweest!',
      front: 'De voorste gaat erin.',
      back: 'Wie eruit komt, sluit achteraan aan.',
      help: 'De voorste, in deze tunnel.',
    },
    en: {
      say: 'Take turns, please!',
      win: 'Everybody had a turn!',
      front: 'The front one goes in.',
      back: 'Whoever comes out joins the back.',
      help: 'The front one, into this tunnel.',
    },
    de: {
      say: 'Schön der Reihe nach!',
      win: 'Alle waren dran!',
      front: 'Der Vorderste geht rein.',
      back: 'Wer rauskommt, stellt sich hinten an.',
      help: 'Der Vorderste, in diesen Tunnel.',
    },
    fr: {
      say: 'Chacun son tour !',
      win: 'Tout le monde a eu son tour !',
      front: 'Le premier entre.',
      back: 'Qui sort se remet derrière.',
      help: 'Le premier, dans ce tunnel.',
    },
    es: {
      say: '¡Cada uno a su turno!',
      win: '¡Todos han tenido su turno!',
      front: 'Entra el primero de la fila.',
      back: 'Quien sale se pone al final.',
      help: 'El primero, a este túnel.',
    },
    pt: {
      say: 'Cada um na sua vez!',
      win: 'Todo mundo teve a sua vez!',
      front: 'O primeiro da fila entra.',
      back: 'Quem sai vai para o fim.',
      help: 'O primeiro, neste túnel.',
    },
    it: {
      say: 'A turno, mi raccomando!',
      win: 'Tutti hanno avuto il turno!',
      front: 'Entra il primo della fila.',
      back: 'Chi esce torna in fondo.',
      help: 'Il primo, in questo tunnel.',
    },
    pl: {
      say: 'Każdy po kolei!',
      win: 'Każdy miał swoją kolej!',
      front: 'Pierwszy wchodzi.',
      back: 'Kto wyjdzie, staje na końcu.',
      help: 'Pierwszy, do tego tunelu.',
    },
    tr: {
      say: 'Herkes sırasını beklesin!',
      win: 'Herkese sıra geldi!',
      front: 'En öndeki içeri girer.',
      back: 'Çıkan, sıranın sonuna geçer.',
      help: 'En öndeki, bu tünele.',
    },
    id: {
      say: 'Antre yang tertib, ya!',
      win: 'Semua sudah dapat giliran!',
      front: 'Yang paling depan masuk.',
      back: 'Yang keluar antre di belakang.',
      help: 'Yang depan, ke terowongan ini.',
    },
    ru: {
      say: 'Все по очереди!',
      win: 'Каждый дождался своей очереди!',
      front: 'Первый идёт внутрь.',
      back: 'Кто вышел, встаёт в конец.',
      help: 'Первого — в этот туннель.',
    },
    ar: {
      say: 'كلٌّ في دوره!',
      win: 'كلٌّ أخذ دوره!',
      front: 'الأول يدخل.',
      back: 'من يخرج يقف في الآخر.',
      help: 'الأول، في هذا النفق.',
    },
    hi: {
      say: 'अपनी बारी का इंतज़ार!',
      win: 'सबकी बारी आ गई!',
      front: 'सबसे आगे वाला अंदर जाए।',
      back: 'जो निकले, वह पीछे लगे।',
      help: 'आगे वाला, इस सुरंग में।',
    },
    'zh-Hans': { say: '请排队，一个一个来！', win: '大家都轮到过啦！', front: '排第一个的进去。', back: '出来的排到队尾。', help: '排第一个的，进这条地道。' },
    ja: {
      say: 'じゅんばんだよ！',
      win: 'みんな じゅんばんが きたね！',
      front: 'いちばん まえの こが はいる。',
      back: 'でた こは うしろに ならぶ。',
      help: 'まえの こを この トンネルへ。',
    },
    ko: {
      say: '차례차례 해요!',
      win: '모두 차례가 돌아왔어!',
      front: '맨 앞 친구가 들어가.',
      back: '나온 친구는 맨 뒤에 서.',
      help: '맨 앞 친구를 이 굴로.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // Once, after the first push of the level: the rule of the queue has just been seen.
  turned: (turn) => (turn.closed.length === 0 && turn.before.spots.every((id, spot) => id === spot) ? { key: 'back' } : null),
  help: (help) => ('step' in help && help.step === 1 ? { key: 'help' } : null),
  waiting: () => ({ key: 'front' }),
};
