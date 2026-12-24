/** @file Pip's words for the mouse (docs/onboarding.md section 5): it is at home everywhere. */
import { readLevel } from '../../../shared/hill.js';

/** @type {import('./index.js').CoachIdea} */
export const mouse = {
  name: 'mouse',
  uses: (level) => level.rows.join('').includes('*') || Boolean(level.out?.includes('*')),
  messages: {
    nl: {
      say: 'Muis is met iedereen bevriend.',
      win: 'Muis woont overal graag.',
      waiting: 'Muis mag in elke tunnel.',
      fits: 'Muis mag er gewoon bij!',
    },
    en: {
      say: 'Mouse is friends with everyone.',
      win: 'Mouse is happy anywhere.',
      waiting: 'Mouse may be in any tunnel.',
      fits: 'Mouse fits right in!',
    },
    de: {
      say: 'Die Maus ist mit allen befreundet.',
      win: 'Die Maus wohnt überall gern.',
      waiting: 'Die Maus darf in jeden Tunnel.',
      fits: 'Die Maus passt einfach dazu!',
    },
    fr: {
      say: 'La souris est amie avec tous.',
      win: 'La souris est bien partout.',
      waiting: 'La souris va dans tous les tunnels.',
      fits: 'La souris a sa place ici !',
    },
    es: {
      say: 'El ratón es amigo de todos.',
      win: 'Al ratón le gusta todo.',
      waiting: 'El ratón cabe en cualquier túnel.',
      fits: '¡El ratón encaja de maravilla!',
    },
    pt: {
      say: 'O ratinho é amigo de todos.',
      win: 'O ratinho gosta de qualquer lugar.',
      waiting: 'O ratinho pode ir em qualquer túnel.',
      fits: 'O ratinho se encaixa direitinho!',
    },
    it: {
      say: 'Il topo è amico di tutti.',
      win: 'Il topo sta bene ovunque.',
      waiting: 'Il topo va in ogni tunnel.',
      fits: 'Il topo ci sta benissimo!',
    },
    pl: {
      say: 'Mysz przyjaźni się z każdym.',
      win: 'Myszy wszędzie dobrze.',
      waiting: 'Mysz może być w każdym tunelu.',
      fits: 'Mysz świetnie tu pasuje!',
    },
    tr: {
      say: 'Fare herkesle arkadaş.',
      win: 'Fare her yerde mutlu.',
      waiting: 'Fare her tünelde kalabilir.',
      fits: 'Fare buraya da yakıştı!',
    },
    id: {
      say: 'Tikus berteman dengan semua.',
      win: 'Tikus betah di mana saja.',
      waiting: 'Tikus boleh di terowongan mana pun.',
      fits: 'Tikus cocok saja di sini!',
    },
    ru: {
      say: 'Мышка дружит со всеми.',
      win: 'Мышке везде хорошо.',
      waiting: 'Мышке можно в любой туннель.',
      fits: 'Мышка тут к месту!',
    },
    ar: {
      say: 'الفأر صديق الجميع.',
      win: 'الفأر سعيد في أي مكان.',
      waiting: 'الفأر يمكنه دخول أي نفق.',
      fits: 'الفأر ينسجم هنا تمامًا!',
    },
    hi: {
      say: 'चूहा सबका दोस्त है।',
      win: 'चूहा हर जगह खुश है।',
      waiting: 'चूहा किसी भी सुरंग में रहे।',
      fits: 'चूहा यहाँ भी जँचता है!',
    },
    'zh-Hans': { say: '小老鼠和谁都是朋友。', win: '小老鼠住哪儿都开心。', waiting: '小老鼠进哪条地道都行。', fits: '小老鼠正好合得来！' },
    ja: {
      say: 'ねずみは みんなと ともだち。',
      win: 'ねずみは どこでも ごきげん。',
      waiting: 'ねずみは どの トンネルでも いいよ。',
      fits: 'ねずみも いっしょで オーケー！',
    },
    ko: { say: '생쥐는 모두와 친구야.', win: '생쥐는 어디서나 즐거워.', waiting: '생쥐는 어느 굴에나 괜찮아.', fits: '생쥐도 함께라서 좋아!' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  waiting: () => ({ key: 'waiting' }),
  /** A tunnel is right with the mouse in it. */
  turned(turn, level, crew) {
    const { homes } = readLevel(level);
    const beside = turn.closed.some((home) => homes[home].spots.some((spot) => crew[turn.state.spots[spot]].animal === 'mouse'));
    return beside ? { key: 'fits' } : null;
  },
};
