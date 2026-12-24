/**
 * @file Pip's words for his bed (docs/design.md section 4, docs/onboarding.md section 5): the level
 * is solved when everybody is at home and Pip lies in his bed.
 */

import { BADGER, familyOfLetter, lettersOf, MOUSE, readLevel } from '../../../shared/hill.js';

/** @typedef {import('./index.js').CoachIdea} CoachIdea */

/** @type {CoachIdea} */
export const bed = {
  name: 'bed',
  uses: (level) => !!level.bed,
  messages: {
    nl: {
      say: 'Ik ben moe. Duw me naar bed!',
      win: 'Welterusten…',
      inBed: 'Lekker liggen! Nu de anderen.',
      awake: 'O, ik ben weer wakker.',
      bedtime: 'En nu ik nog naar bed!',
      pushIn: 'Duw me maar weer naar binnen.',
    },
    en: {
      say: 'I’m tired. Push me to bed!',
      win: 'Good night…',
      inBed: 'So cosy! Now the others.',
      awake: 'Oh, I’m awake again.',
      bedtime: 'And now me, into bed!',
      pushIn: 'Push me back inside.',
    },
    de: {
      say: 'Ich bin müde. Schieb mich ins Bett!',
      win: 'Gute Nacht…',
      inBed: 'So kuschelig! Jetzt die anderen.',
      awake: 'Oh, ich bin wieder wach.',
      bedtime: 'Und jetzt ich, ab ins Bett!',
      pushIn: 'Schieb mich wieder rein.',
    },
    fr: {
      say: 'J’ai sommeil. Pousse-moi au lit !',
      win: 'Bonne nuit…',
      inBed: 'Bien au chaud ! Aux autres, maintenant.',
      awake: 'Oh, me voilà réveillé.',
      bedtime: 'Et maintenant, moi au lit !',
      pushIn: 'Repousse-moi à l’intérieur.',
    },
    es: {
      say: 'Tengo sueño. ¡Empújame a la cama!',
      win: 'Buenas noches…',
      inBed: '¡Qué a gusto! Ahora los demás.',
      awake: 'Uy, me he vuelto a despertar.',
      bedtime: '¡Y ahora yo, a la cama!',
      pushIn: 'Empújame otra vez adentro.',
    },
    pt: {
      say: 'Estou com sono. Me empurre pra cama!',
      win: 'Boa noite…',
      inBed: 'Que quentinho! Agora os outros.',
      awake: 'Ih, acordei de novo.',
      bedtime: 'E agora eu, pra cama!',
      pushIn: 'Me empurre pra dentro de novo.',
    },
    it: {
      say: 'Ho sonno. Spingimi a letto!',
      win: 'Buonanotte…',
      inBed: 'Che bel calduccio! Ora gli altri.',
      awake: 'Oh, sono di nuovo sveglio.',
      bedtime: 'E adesso io, a letto!',
      pushIn: 'Rispingimi dentro.',
    },
    pl: {
      say: 'Jestem śpiący. Pchnij mnie do łóżka!',
      win: 'Dobranoc…',
      inBed: 'Jak miło! Teraz pozostali.',
      awake: 'O, znowu nie śpię.',
      bedtime: 'A teraz ja do łóżka!',
      pushIn: 'Wepchnij mnie z powrotem.',
    },
    tr: {
      say: 'Uykum geldi. Beni yatağa it!',
      win: 'İyi geceler…',
      inBed: 'Ne rahat! Sıra diğerlerinde.',
      awake: 'A, yine uyandım.',
      bedtime: 'Şimdi de ben yatağa!',
      pushIn: 'Beni tekrar içeri it.',
    },
    id: {
      say: 'Aku mengantuk. Dorong aku ke kasur!',
      win: 'Selamat tidur…',
      inBed: 'Enaknya! Sekarang yang lain.',
      awake: 'Eh, aku bangun lagi.',
      bedtime: 'Sekarang aku juga, ke kasur!',
      pushIn: 'Dorong aku masuk lagi.',
    },
    ru: {
      say: 'Хочу спать. Толкни меня в кроватку!',
      win: 'Спокойной ночи…',
      inBed: 'Как уютно! Теперь остальные.',
      awake: 'Ой, я опять проснулся.',
      bedtime: 'А теперь и мне спать!',
      pushIn: 'Толкни меня обратно внутрь.',
    },
    ar: {
      say: 'أنا نعسان. ادفعني إلى السرير!',
      win: 'تصبح على خير…',
      inBed: 'ما أدفأه! والآن الآخرون.',
      awake: 'أوه، صحوت من جديد.',
      bedtime: 'والآن أنا إلى السرير!',
      pushIn: 'ادفعني إلى الداخل ثانية.',
    },
    hi: {
      say: 'मुझे नींद आई है। बिस्तर तक धकेलो!',
      win: 'शुभ रात्रि…',
      inBed: 'कितना आराम! अब बाकी सब।',
      awake: 'अरे, मैं फिर जाग गया।',
      bedtime: 'और अब मैं भी बिस्तर में!',
      pushIn: 'मुझे फिर अंदर धकेलो।',
    },
    'zh-Hans': {
      say: '我困了，把我推到床上吧！',
      win: '晚安……',
      inBed: '真舒服！现在轮到大家了。',
      awake: '哎呀，我又醒了。',
      bedtime: '现在轮到我上床啦！',
      pushIn: '再把我推进去吧。',
    },
    ja: {
      say: 'ねむいよ。ベッドまで おして！',
      win: 'おやすみ……',
      inBed: 'ぬくぬく！ つぎは みんなだね。',
      awake: 'あれ、また めが さめた。',
      bedtime: 'さあ、ぼくも ベッドへ！',
      pushIn: 'もういちど なかへ おして。',
    },
    ko: {
      say: '졸려. 침대까지 밀어 줘!',
      win: '잘 자…',
      inBed: '포근해! 이제 다른 친구들 차례.',
      awake: '어, 다시 깼네.',
      bedtime: '이제 나도 침대로!',
      pushIn: '나를 다시 안으로 밀어 줘.',
    },
  },
  say: () => ({ key: 'say' }),
  win: () => ({ key: 'win' }),

  turned(turn, level, crew) {
    const hill = readLevel(level);
    const spot = /** @type {number} */ (hill.bed);
    const pip = crew.findIndex(({ animal }) => animal === 'pip');
    const [was, is] = [turn.before.spots[spot] === pip, turn.state.spots[spot] === pip];
    if (is && !was) return { key: 'inBed' };
    if (was && !is) return { key: 'awake' };
    if (turn.popped !== pip) return null;
    // Pip stands outside: is everybody else at home? The mouse and the badger fit everywhere.
    const letters = lettersOf(level);
    const home = hill.homes.every(({ spots }) => new Set(spots.map((one) => letters[turn.state.spots[one]])
      .filter((letter) => letter !== MOUSE && letter !== BADGER).map(familyOfLetter)).size <= 1);
    return { key: home ? 'bedtime' : 'pushIn' };
  },
};
