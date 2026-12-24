/** @file Pip's words for the sleepover: everybody in a tunnel is different (docs/onboarding.md section 5). */

import { familyOfLetter, lettersOf, readLevel } from '../../../shared/hill.js';

/** How many pairs of the same family share a tunnel.
 * @param {import('../../../contracts.js').Level} level @param {number[]} state */
function pairs(level, state) {
  const letters = lettersOf(level);
  return readLevel(level).homes.reduce((sum, { spots }) => {
    /** @type {Map<string, number>} */
    const found = new Map();
    let same = 0;
    for (const spot of spots) {
      const family = familyOfLetter(letters[state[spot]]);
      if (!family) continue;
      same += found.get(family) ?? 0;
      found.set(family, (found.get(family) ?? 0) + 1);
    }
    return sum + same;
  }, 0);
}

/** @type {import('./index.js').CoachIdea} */
export const mixed = {
  name: 'mixed',
  uses: (level) => !!level.mixed,
  messages: {
    nl: {
      say: 'Logeerfeest! In elke tunnel allemaal anderen.',
      win: 'Iedereen logeert bij iedereen!',
      same: 'Die twee zien elkaar elke dag al.',
      together: 'Allemaal anderen! Gezellig.',
    },
    en: {
      say: 'Sleepover! Everyone in a tunnel is different.',
      win: 'Everybody stays with everybody!',
      same: 'Those two see each other every day.',
      together: 'All different! How cosy.',
    },
    de: {
      say: 'Pyjamaparty! Im Tunnel sind alle verschieden.',
      win: 'Jeder schläft bei jedem!',
      same: 'Die zwei sehen sich jeden Tag.',
      together: 'Lauter verschiedene! Wie gemütlich.',
    },
    fr: {
      say: 'Soirée pyjama ! Tous différents par tunnel.',
      win: 'Tout le monde dort chez tout le monde !',
      same: 'Ces deux-là se voient tous les jours.',
      together: 'Tous différents ! Que c’est chouette.',
    },
    es: {
      say: '¡Noche de pijamas! Todos distintos por túnel.',
      win: '¡Todos duermen con todos!',
      same: 'Esos dos se ven cada día.',
      together: '¡Todos distintos! Qué bien.',
    },
    pt: {
      say: 'Festa do pijama! Todos diferentes no túnel.',
      win: 'Todo mundo dorme com todo mundo!',
      same: 'Esses dois se veem todo dia.',
      together: 'Todos diferentes! Que gostoso.',
    },
    it: {
      say: 'Pigiama party! In ogni tunnel tutti diversi.',
      win: 'Tutti dormono con tutti!',
      same: 'Quei due si vedono ogni giorno.',
      together: 'Tutti diversi! Che bello.',
    },
    pl: {
      say: 'Piżama party! W każdym tunelu sami inni.',
      win: 'Każdy nocuje u każdego!',
      same: 'Ci dwaj widzą się codziennie.',
      together: 'Sami różni! Jak miło.',
    },
    tr: {
      say: 'Pijama partisi! Her tünelde herkes farklı.',
      win: 'Herkes herkeste kalıyor!',
      same: 'Bu ikisi zaten her gün görüşür.',
      together: 'Hepsi farklı! Ne güzel.',
    },
    id: {
      say: 'Pesta menginap! Tiap terowongan campur.',
      win: 'Semua menginap bersama semua!',
      same: 'Dua itu bertemu tiap hari.',
      together: 'Semuanya berbeda! Asyiknya.',
    },
    ru: {
      say: 'Пижамы! В туннеле все разные.',
      win: 'Все ночуют у всех!',
      same: 'Эти двое видятся каждый день.',
      together: 'Все разные! Как здорово.',
    },
    ar: {
      say: 'حفلة مبيت! في كل نفق الكل مختلف.',
      win: 'الكل يبيت عند الكل!',
      same: 'هذان يتقابلان كل يوم.',
      together: 'كلهم مختلفون! ما أجمل هذا.',
    },
    hi: {
      say: 'रात की पार्टी! हर सुरंग में सब अलग।',
      win: 'सब सबके साथ सो रहे हैं!',
      same: 'ये दोनों तो रोज़ मिलते हैं।',
      together: 'सब अलग-अलग! कितना मज़ा।',
    },
    'zh-Hans': { say: '过夜派对！每条地道里都不一样。', win: '大家都和大家一起过夜！', same: '这两个天天见面呢。', together: '全都不一样！真热闹。' },
    ja: {
      say: 'おとまりかい！ ばらばらで ねよう。',
      win: 'みんなで おとまり！',
      same: 'その ふたりは まいにち あってるよ。',
      together: 'みんな ちがう こ！ たのしいね。',
    },
    ko: { say: '파자마 파티! 굴마다 모두 다른 친구.', win: '모두가 모두랑 자고 가!', same: '그 둘은 매일 보잖아.', together: '모두 다른 친구! 정겹다.' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // a tunnel full of different ones is the news; else two of a family have just met
  turned(turn, level) {
    if (turn.closed.length) return { key: 'together' };
    return pairs(level, turn.state.spots) > pairs(level, turn.before.spots) ? { key: 'same' } : null;
  },
  waiting: () => ({ key: 'say' }),
};
