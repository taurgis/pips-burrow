/** @file Pip's words for the photo: a tunnel has to look like it, in the same order (docs/onboarding.md section 5). */

import { lettersOf, readLevel } from '../../../shared/hill.js';

/** How many places hold who the photo shows there.
 * @param {import('../../../contracts.js').Level} level @param {number[]} state */
function inPlace(level, state) {
  const letters = lettersOf(level);
  return readLevel(level).homes.reduce((sum, { spots }, h) => {
    const photo = level.photos?.[h];
    return sum + (photo ? spots.filter((spot, i) => letters[state[spot]] === photo[i]).length : 0);
  }, 0);
}

/** @type {import('./index.js').CoachIdea} */
export const photos = {
  name: 'photos',
  uses: (level) => !!level.photos,
  messages: {
    nl: {
      say: 'Maak de tunnel zoals op de foto.',
      win: 'Klik! Precies de foto.',
      right: 'Die zit al goed.',
      done: 'Klik! Die tunnel klopt.',
    },
    en: {
      say: 'Make the tunnel look like the photo.',
      win: 'Click! Just like the photo.',
      right: 'That one is right already.',
      done: 'Click! That tunnel matches.',
    },
    de: {
      say: 'Mach den Tunnel wie auf dem Foto.',
      win: 'Klick! Genau wie das Foto.',
      right: 'Der sitzt schon richtig.',
      done: 'Klick! Dieser Tunnel stimmt.',
    },
    fr: {
      say: 'Fais le tunnel comme la photo.',
      win: 'Clic ! Pareil que la photo.',
      right: 'Celui-là est déjà bien placé.',
      done: 'Clic ! Ce tunnel est bon.',
    },
    es: {
      say: 'Deja el túnel como en la foto.',
      win: '¡Clic! Igual que la foto.',
      right: 'Ese ya está bien puesto.',
      done: '¡Clic! Ese túnel ya coincide.',
    },
    pt: {
      say: 'Deixe o túnel igual à foto.',
      win: 'Clique! Igualzinho à foto.',
      right: 'Esse já está no lugar.',
      done: 'Clique! Esse túnel ficou certo.',
    },
    it: {
      say: 'Fai il tunnel come nella foto.',
      win: 'Click! Proprio come la foto.',
      right: 'Quello è già a posto.',
      done: 'Click! Quel tunnel è giusto.',
    },
    pl: {
      say: 'Ułóż tunel jak na zdjęciu.',
      win: 'Pstryk! Jak na zdjęciu.',
      right: 'Ten już stoi dobrze.',
      done: 'Pstryk! Ten tunel pasuje.',
    },
    tr: {
      say: 'Tüneli fotoğraftaki gibi yap.',
      win: 'Klik! Tıpkı fotoğraftaki gibi.',
      right: 'O zaten doğru yerde.',
      done: 'Klik! Bu tünel tamam.',
    },
    id: {
      say: 'Buat terowongannya seperti di foto.',
      win: 'Klik! Persis seperti fotonya.',
      right: 'Yang itu sudah pas.',
      done: 'Klik! Terowongan itu cocok.',
    },
    ru: {
      say: 'Сделай туннель как на фото.',
      win: 'Щёлк! Точно как на фото.',
      right: 'Этот уже на месте.',
      done: 'Щёлк! Этот туннель готов.',
    },
    ar: {
      say: 'اجعل النفق مثل الصورة.',
      win: 'تك! تمامًا مثل الصورة.',
      right: 'هذا في مكانه من قبل.',
      done: 'تك! هذا النفق مطابق.',
    },
    hi: {
      say: 'सुरंग को फ़ोटो जैसा बनाओ।',
      win: 'क्लिक! बिल्कुल फ़ोटो जैसा।',
      right: 'वह तो पहले से सही है।',
      done: 'क्लिक! यह सुरंग सही हो गई।',
    },
    'zh-Hans': { say: '把地道排得和照片一样。', win: '咔嚓！和照片一模一样。', right: '那个已经站对了。', done: '咔嚓！这条地道对上了。' },
    ja: { say: 'しゃしんと おなじに してね。', win: 'パシャ！ しゃしん そっくり。', right: 'その こは もう ぴったり。', done: 'パシャ！ この トンネルは できた。' },
    ko: { say: '사진처럼 굴을 만들어 봐.', win: '찰칵! 사진이랑 똑같아.', right: '그 친구는 벌써 맞아.', done: '찰칵! 그 굴은 다 됐어.' },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),
  // a whole photo is the news; else one more stands where the photo shows them
  turned(turn, level) {
    if (turn.closed.length) return { key: 'done' };
    return inPlace(level, turn.state.spots) > inPlace(level, turn.before.spots) ? { key: 'right' } : null;
  },
  waiting: () => ({ key: 'say' }),
};
