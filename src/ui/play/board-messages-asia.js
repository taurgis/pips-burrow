/** What the buttons over the board are called: ar, hi, zh-Hans, ja, ko. See `board-messages.js`. */
export default {
  ar: {
    board: 'التلة', tunnel: 'النفق {n}', ladder: 'السلّم {n}', left: 'اليسار', right: 'اليمين', top: 'الأعلى',
    bottom: 'الأسفل', way: '{way}، {side}: {who}', list: '، ', stop: '. ', little: '{animal} (صغير)',
    sign: 'لافتة: {animal}', lamp: 'المصباح مضاء', noWay: 'لا مدخل من {side}', outside: 'في الخارج: {animal}',
    next: 'يدخل الآن', choose: 'اضغط ليذهب أولًا', first: 'في الخارج، في الأمام: {animal}',
    second: 'في الخارج، في الخلف: {animal}', help: 'اضغط للمساعدة', came: 'خرج من {side}: {animal}',
    turn: 'الدور على: {animal}',
    animal: {
      rabbit: 'أرنب', mole: 'خلد', hedgehog: 'قنفذ', toad: 'علجوم', otter: 'ثعلب الماء', shelduck: 'شهرمان',
      bat: 'خفاش', squirrel: 'سنجاب', mouse: 'فأر', badger: 'غرير', pip: 'Pip',
    },
  },
  hi: {
    board: 'पहाड़ी', tunnel: 'सुरंग {n}', ladder: 'सीढ़ी {n}', left: 'बाएँ', right: 'दाएँ', top: 'ऊपर',
    bottom: 'नीचे', way: '{way}, {side}: {who}', list: ', ', stop: '। ', little: '{animal} (बच्चा)',
    sign: 'तख्ती: {animal}', lamp: 'बत्ती जल रही है', noWay: '{side} से रास्ता बंद', outside: 'बाहर: {animal}',
    next: 'अब अंदर जाएगा', choose: 'पहले जाने के लिए दबाओ', first: 'बाहर, आगे: {animal}',
    second: 'बाहर, पीछे: {animal}', help: 'मदद के लिए दबाओ', came: '{side} से बाहर: {animal}',
    turn: 'अब बारी: {animal}',
    animal: {
      rabbit: 'खरगोश', mole: 'छछूंदर', hedgehog: 'काँटेदार चूहा', toad: 'टोड', otter: 'ऊदबिलाव',
      shelduck: 'शाह चकवा', bat: 'चमगादड़', squirrel: 'गिलहरी', mouse: 'चूहा', badger: 'बिज्जू', pip: 'Pip',
    },
  },
  'zh-Hans': {
    board: '小山', tunnel: '地道{n}', ladder: '梯子{n}', left: '左边', right: '右边', top: '上面', bottom: '下面',
    way: '{way}，{side}：{who}', list: '、', stop: '。', little: '{animal}宝宝', sign: '牌子：{animal}', lamp: '灯亮着',
    noWay: '{side}进不去', outside: '外面：{animal}', next: '接下来进去', choose: '按一下先去', first: '外面，前面：{animal}',
    second: '外面，后面：{animal}', help: '按一下求助', came: '从{side}出来：{animal}', turn: '轮到：{animal}',
    animal: {
      rabbit: '兔子', mole: '鼹鼠', hedgehog: '刺猬', toad: '蟾蜍', otter: '水獭', shelduck: '麻鸭', bat: '蝙蝠',
      squirrel: '松鼠', mouse: '小老鼠', badger: '獾', pip: 'Pip',
    },
  },
  ja: {
    board: 'おか', tunnel: 'トンネル {n}', ladder: 'はしご {n}', left: 'ひだり', right: 'みぎ', top: 'うえ', bottom: 'した',
    way: '{way}、{side}：{who}', list: '、', stop: '。', little: '{animal}の こども', sign: 'かんばん：{animal}',
    lamp: 'ランプが ついてる', noWay: '{side}からは はいれない', outside: 'そと：{animal}', next: 'つぎに はいる', choose: 'おすと さきに いく',
    first: 'そと、まえ：{animal}', second: 'そと、うしろ：{animal}', help: 'おすと ヒント', came: '{side}から でた：{animal}',
    turn: 'つぎの ばん：{animal}',
    animal: {
      rabbit: 'うさぎ', mole: 'もぐら', hedgehog: 'はりねずみ', toad: 'ひきがえる', otter: 'かわうそ', shelduck: 'つくしがも', bat: 'こうもり',
      squirrel: 'りす', mouse: 'ねずみ', badger: 'あなぐま', pip: 'Pip',
    },
  },
  ko: {
    board: '언덕', tunnel: '굴 {n}', ladder: '사다리 {n}', left: '왼쪽', right: '오른쪽', top: '위', bottom: '아래',
    way: '{way}, {side}: {who}', list: ', ', stop: '. ', little: '아기 {animal}', sign: '푯말: {animal}', lamp: '불 켜짐',
    noWay: '{side} 입구 없음', outside: '밖: {animal}', next: '다음에 들어가', choose: '누르면 먼저 가', first: '밖, 앞: {animal}',
    second: '밖, 뒤: {animal}', help: '누르면 도움말', came: '{side}에서 나옴: {animal}', turn: '이제 차례: {animal}',
    animal: {
      rabbit: '토끼', mole: '두더지', hedgehog: '고슴도치', toad: '두꺼비', otter: '수달', shelduck: '혹부리오리', bat: '박쥐',
      squirrel: '다람쥐', mouse: '생쥐', badger: '오소리', pip: 'Pip',
    },
  },
};
