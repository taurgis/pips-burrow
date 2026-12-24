/**
 * @file Pip's words for two rooms (docs/onboarding.md section 5): a home is the
 * left or the right half of two tunnels, not a tunnel.
 */

/** @type {import('./index.js').CoachIdea} */
export const rooms = {
  name: 'rooms',
  uses: (level) => Boolean(level.rooms),
  messages: {
    nl: {
      say: 'Hier wonen ze links en rechts.',
      win: 'Elke kamer vol!',
      waiting: 'Links één familie, rechts een andere.',
    },
    en: {
      say: 'Here they live left and right.',
      win: 'Each room is full!',
      waiting: 'One family left, another right.',
    },
    de: {
      say: 'Hier wohnt man links und rechts.',
      win: 'Jedes Zimmer voll!',
      waiting: 'Links eine Familie, rechts eine.',
    },
    fr: {
      say: 'Ici, on habite gauche et droite.',
      win: 'Chaque chambre est pleine !',
      waiting: 'Une famille à gauche, une autre.',
    },
    es: { say: 'Aquí viven a cada lado.', win: '¡Cada cuarto está lleno!', waiting: 'Una familia a cada lado.' },
    pt: { say: 'Aqui moram de cada lado.', win: 'Cada quarto está cheio!', waiting: 'Uma família de cada lado.' },
    it: {
      say: 'Qui abitano a sinistra e destra.',
      win: 'Ogni stanza è piena!',
      waiting: 'Una famiglia per ogni lato.',
    },
    pl: {
      say: 'Tu mieszka się po bokach.',
      win: 'Każdy pokój pełny!',
      waiting: 'Z lewej rodzina, z prawej inna.',
    },
    tr: { say: 'Burada sağda ve solda oturulur.', win: 'Her oda doldu!', waiting: 'Solda bir aile, sağda başka.' },
    id: {
      say: 'Di sini tinggal kiri kanan.',
      win: 'Tiap kamar penuh!',
      waiting: 'Kiri satu keluarga, kanan lain.',
    },
    ru: {
      say: 'Здесь живут слева и справа.',
      win: 'Все комнаты полны!',
      waiting: 'Слева одна семья, справа другая.',
    },
    ar: { say: 'هنا يسكنون يمينًا ويسارًا.', win: 'كل غرفة امتلأت!', waiting: 'عائلة يسارًا وأخرى يمينًا.' },
    hi: { say: 'यहाँ बाएँ और दाएँ रहते हैं।', win: 'हर कमरा भर गया!', waiting: 'बाएँ एक परिवार, दाएँ दूसरा।' },
    'zh-Hans': { say: '这里分左右两边住。', win: '每个房间都住满啦！', waiting: '左边一家，右边另一家。' },
    ja: { say: 'ここは ひだりと みぎに すむよ。', win: 'どの へやも いっぱい！', waiting: 'ひだりと みぎで ちがう かぞく。' },
    ko: { say: '여긴 왼쪽 오른쪽에 살아.', win: '방마다 꽉 찼어!', waiting: '왼쪽 한 가족, 오른쪽 다른 가족.' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  waiting: (level) => ({ key: 'waiting', hand: { push: level.plan[0] } }),
};
