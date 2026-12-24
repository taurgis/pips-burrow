/**
 * @file Pip's words for the bend (docs/onboarding.md section 5): two tunnels
 * that are one long way, so that somebody goes in above and comes out below.
 */
import { readLevel } from '../../../shared/hill.js';

/** @type {import('./index.js').CoachIdea} */
export const bend = {
  name: 'bend',
  uses: (level) => Boolean(level.bends?.some(Boolean)),
  messages: {
    nl: {
      say: 'Boven erin, onder eruit!',
      win: 'Mooi de bocht om!',
      waiting: 'Die twee zijn één lange tunnel.',
      help: 'Dit is één lange tunnel.',
    },
    en: {
      say: 'In at the top, out below!',
      win: 'Nicely round the bend!',
      waiting: 'These two are one long tunnel.',
      help: 'This is one long tunnel.',
    },
    de: {
      say: 'Oben rein, unten raus!',
      win: 'Schön um die Kurve!',
      waiting: 'Das ist ein langer Tunnel.',
      help: 'Das ist ein langer Tunnel.',
    },
    fr: {
      say: 'Entre en haut, sors en bas !',
      win: 'Joli virage !',
      waiting: 'Ces deux-là n’en font qu’un.',
      help: 'C’est un seul long tunnel.',
    },
    es: {
      say: '¡Entra arriba, sale abajo!',
      win: '¡Qué buena curva!',
      waiting: 'Los dos son un túnel largo.',
      help: 'Este es un túnel largo.',
    },
    pt: {
      say: 'Entra em cima, sai embaixo!',
      win: 'Que bela curva!',
      waiting: 'Os dois são um túnel só.',
      help: 'Este é um túnel comprido.',
    },
    it: {
      say: 'Dentro in alto, fuori sotto!',
      win: 'Che bella curva!',
      waiting: 'Quei due sono un tunnel solo.',
      help: 'Questo è un unico tunnel lungo.',
    },
    pl: {
      say: 'Górą wchodzi, dołem wychodzi!',
      win: 'Ładnie po zakręcie!',
      waiting: 'Te dwa to jeden tunel.',
      help: 'To jest jeden długi tunel.',
    },
    tr: {
      say: 'Üstten gir, alttan çık!',
      win: 'Virajı güzel döndün!',
      waiting: 'Bu ikisi tek uzun tünel.',
      help: 'Bu tek bir uzun tünel.',
    },
    id: {
      say: 'Masuk di atas, keluar bawah!',
      win: 'Belokannya mulus!',
      waiting: 'Dua ini satu terowongan panjang.',
      help: 'Ini satu terowongan panjang.',
    },
    ru: {
      say: 'Сверху вошёл, снизу вышел!',
      win: 'Отличный поворот!',
      waiting: 'Эти два — один длинный туннель.',
      help: 'Это один длинный туннель.',
    },
    ar: {
      say: 'ادخل من فوق، اخرج تحت!',
      win: 'منعطف جميل!',
      waiting: 'هذان نفق طويل واحد.',
      help: 'هذا نفق طويل واحد.',
    },
    hi: {
      say: 'ऊपर से अंदर, नीचे से बाहर!',
      win: 'क्या बढ़िया मोड़!',
      waiting: 'ये दोनों एक लंबी सुरंग हैं।',
      help: 'यह एक लंबी सुरंग है।',
    },
    'zh-Hans': { say: '上面进，下面出！', win: '拐弯拐得真漂亮！', waiting: '这两条是一条长地道。', help: '这是一条长长的地道。' },
    ja: { say: 'うえから はいって したから でる！', win: 'くるっと まがれたね！', waiting: 'この ふたつは ながい トンネル。', help: 'ながい トンネルだよ。' },
    ko: { say: '위로 들어가 아래로 나와!', win: '멋지게 돌았어!', waiting: '둘은 하나의 긴 굴이야.', help: '이건 하나의 긴 굴이야.' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // The hand only shows a first push that goes round the bend: beside another one the words would be about the wrong tunnel.
  waiting: (level) => {
    const push = level.plan[0];
    return push && readLevel(level).ways[push.way].kind === 'bend' ? { key: 'waiting', hand: { push } } : { key: 'waiting' };
  },
  // The first step of help lights both tunnels of the way: say why.
  help: (help, level) => (
    'step' in help && help.step === 1 && readLevel(level).ways[help.way].kind === 'bend' ? { key: 'help' } : null),
};
