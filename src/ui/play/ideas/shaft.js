/** @file Pip's words for the shaft, and for two of them (docs/onboarding.md section 5). */

import { readLevel } from '../../../shared/hill.js';

/** The number of the first shaft among the ways: its top is where the hand goes. */
const firstShaft = (level) => readLevel(level).ways.findIndex((way) => way.kind === 'shaft');

/** A child who waits sees a hand on the top of the ladder. */
const waiting = (level) => ({ key: 'say', hand: { push: { way: firstShaft(level), side: /** @type {const} */ (0) }, rest: true } });

/** @type {import('./index.js').CoachIdea} */
export const shaft = {
  name: 'shaft',
  uses: (level) => !!level.shafts?.length,
  messages: {
    nl: { say: 'Nu kan het ook van boven!', win: 'Van boven naar beneden, plop!', ladder: 'Kijk eens naar de ladder.' },
    en: { say: 'Now from above as well!', win: 'From top to bottom, pop!', ladder: 'Have a look at the ladder.' },
    de: {
      say: 'Jetzt geht es auch von oben!',
      win: 'Von oben nach unten, plopp!',
      ladder: 'Schau mal zur Leiter.',
    },
    fr: {
      say: 'Maintenant, on passe aussi par-dessus !',
      win: 'De haut en bas, plop !',
      ladder: 'Regarde un peu l’échelle.',
    },
    es: {
      say: '¡Ahora también se puede desde arriba!',
      win: 'De arriba abajo, ¡plop!',
      ladder: 'Mira la escalera.',
    },
    pt: { say: 'Agora dá por cima também!', win: 'De cima para baixo, plop!', ladder: 'Olhe para a escada.' },
    it: { say: 'Ora si entra anche dall’alto!', win: 'Dall’alto in basso, plop!', ladder: 'Guarda la scala.' },
    pl: { say: 'Teraz można też od góry!', win: 'Z góry na dół, plum!', ladder: 'Spójrz na drabinę.' },
    tr: { say: 'Artık yukarıdan da oluyor!', win: 'Yukarıdan aşağıya, plop!', ladder: 'Merdivene bir bak.' },
    id: { say: 'Sekarang bisa dari atas juga!', win: 'Dari atas ke bawah, plop!', ladder: 'Coba lihat tangganya.' },
    ru: { say: 'Теперь можно и сверху!', win: 'Сверху вниз, плюх!', ladder: 'Посмотри на лестницу.' },
    ar: { say: 'الآن يمكن من فوق أيضًا!', win: 'من فوق إلى تحت، بلوب!', ladder: 'انظر إلى السلّم.' },
    hi: { say: 'अब ऊपर से भी हो सकता है!', win: 'ऊपर से नीचे, पॉप!', ladder: 'ज़रा सीढ़ी को देखो।' },
    'zh-Hans': { say: '现在从上面也行啦！', win: '从上到下，噗！', ladder: '看看那个梯子。' },
    ja: { say: 'こんどは うえからも いけるよ！', win: 'うえから したへ、ぽん！', ladder: 'はしごを みてごらん。' },
    ko: { say: '이제 위에서도 돼!', win: '위에서 아래로, 뽁!', ladder: '사다리를 봐.' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // the first step of help names a tunnel or a ladder
  help: (help, level) => ('step' in help && help.step === 1 && readLevel(level).ways[help.way].kind === 'shaft'
    ? { key: 'ladder' } : null),
  waiting,
};

/** @type {import('./index.js').CoachIdea} */
export const shafts = {
  name: 'shafts',
  uses: (level) => (level.shafts?.length ?? 0) > 1,
  messages: {
    nl: { say: 'Twee schachten! Welke neem je?', win: 'Op en neer, dat ging goed!' },
    en: { say: 'Two shafts! Which one?', win: 'Up and down, well done!' },
    de: { say: 'Zwei Leitern! Welche nimmst du?', win: 'Rauf und runter, gut gemacht!' },
    fr: { say: 'Deux échelles ! Laquelle prends-tu ?', win: 'En haut, en bas, bravo !' },
    es: { say: '¡Dos escaleras! ¿Cuál eliges?', win: 'Arriba y abajo, ¡muy bien!' },
    pt: { say: 'Duas escadas! Qual você pega?', win: 'Sobe e desce, muito bem!' },
    it: { say: 'Due scale! Quale prendi?', win: 'Su e giù, molto bene!' },
    pl: { say: 'Dwie drabiny! Którą wybierasz?', win: 'W górę i w dół, super!' },
    tr: { say: 'İki merdiven! Hangisini seçersin?', win: 'İn çık, çok güzel oldu!' },
    id: { say: 'Dua tangga! Pilih yang mana?', win: 'Naik turun, hebat!' },
    ru: { say: 'Две лестницы! Какую выберешь?', win: 'Вверх и вниз, здорово!' },
    ar: { say: 'سلّمان! أيهما تختار؟', win: 'صعودًا ونزولًا، أحسنت!' },
    hi: { say: 'दो सीढ़ियाँ! कौन सी लोगे?', win: 'ऊपर-नीचे, बहुत बढ़िया!' },
    'zh-Hans': { say: '两个梯子！你选哪个？', win: '上上下下，真棒！' },
    ja: { say: 'はしごが ふたつ！ どっち？', win: 'のぼって おりて、じょうず！' },
    ko: { say: '사다리가 둘! 어느 쪽?', win: '오르락내리락, 잘했어!' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
};
