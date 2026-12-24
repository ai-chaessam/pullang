// 영어 3~4학년. 문제와 문장은 모두 새로 쓴 것이다. 낱말은 교육과정의 초등 권장 낱말에서 주로 골랐다. 적는 방법은 kit.js 의 rows, eng-kit.js 를 본다.
import { rows as T } from './kit.js';
import { table, picWord, wordKo, koWord, hearKo, hearWord, hear } from './eng-kit.js';
const BL = '빈칸에 알맞은 말은?\n@', RE = '알맞은 대답은?\n“@”', KO = '무슨 뜻일까요?\n“@”', WHEN = '이럴 때 하는 말은?\n@', MEAN = '“#” 이 말은 “&”라는 뜻이에요.';
// 알파벳: 모양이 헷갈리는 글자를 오답으로 쓴다
const ABC = [...'abcdefghijklmnopqrstuvwxyz'], MIX = { a: 'oedc', b: 'dpqh', c: 'oeag', d: 'bpqa', e: 'caos', f: 'tjhk', g: 'qypj', h: 'nbkm', i: 'jtre', j: 'igyt', k: 'xhft', l: 'tjkh', m: 'nwuh', n: 'mhur', o: 'caeq', p: 'qbdg', q: 'pgdb', r: 'nvst', s: 'zcex', t: 'fjhk', u: 'nvyw', v: 'uwyx', w: 'mvun', x: 'kyvz', y: 'vgju', z: 'sxnv' };
const abc = f => ABC.map(c => f(c, [...MIX[c]])).join('\n'), up = c => c.toUpperCase(), ye = c => c + ('lmnrLMNR'.includes(c) ? '이에요.' : '예요.');

const FIRST = table(`
  동물: dog=개=🐶, cat=고양이=🐱, bird=새=🐦, fish=물고기=🐟, bear=곰=🐻, lion=사자=🦁, monkey=원숭이=🐵, elephant=코끼리=🐘, tiger=호랑이=🐯, rabbit=토끼=🐰
  먹을거리: apple=사과=🍎, banana=바나나=🍌, grape=포도=🍇, carrot=당근=🥕, tomato=토마토=🍅, bread=빵=🍞, milk=우유=🥛, egg=달걀=🥚, pizza=피자=🍕, cheese=치즈=🧀
  물건: book=책=📕, pencil=연필=✏️, scissors=가위=✂️, clock=시계=⏰, bag=가방=🎒, ball=공=⚽, umbrella=우산=☂️, chair=의자, door=문=🚪, cup=컵
  몸: eye=눈=👁️, nose=코=👃, ear=귀=👂, mouth=입=👄, hand=손=✋, foot=발=🦶, hair=머리카락, arm=팔`);
const NUM = table(`수: one=1, two=2, three=3, four=4, five=5, six=6, seven=7, eight=8, nine=9, ten=10, eleven=11, twelve=12`), COL = table(`색: red=빨간색=🔴, blue=파란색=🔵, yellow=노란색, green=초록색, black=검은색=⚫, white=흰색=⚪, brown=갈색, orange=주황색, purple=보라색, pink=분홍색`);
const FAMILY = table(`
  가족: father=아버지, mother=어머니, brother=남자 형제, sister=여자 형제, grandfather=할아버지, grandmother=할머니, uncle=삼촌, aunt=이모나 고모, son=아들, daughter=딸
  학교: teacher=선생님, student=학생, classroom=교실, desk=책상, chair=의자, eraser=지우개, ruler=자, textbook=교과서, notebook=공책, library=도서관
  과목: math=수학, science=과학, music=음악, art=미술, English=영어, Korean=국어`);
const DAYS = table(`요일: Monday=월요일, Tuesday=화요일, Wednesday=수요일, Thursday=목요일, Friday=금요일, Saturday=토요일, Sunday=일요일`);
const SKY = table(`
  날씨: sunny=햇빛이 나는=☀️, cloudy=구름이 낀=☁️, windy=바람이 부는, rainy=비가 오는=🌧️, snowy=눈이 오는=🌨️
  느낌: hot=더운, cold=추운, warm=따뜻한, cool=시원한
  입을 것: hat=모자, coat=외투, gloves=장갑=🧤, scarf=목도리=🧣, boots=장화, umbrella=우산=☂️, shirt=셔츠`);
const MOOD = table(`기분: happy=행복한=😄, sad=슬픈=😢, angry=화난=😡, tired=피곤한, sleepy=졸린=😴, hungry=배고픈, thirsty=목마른, scared=무서운=😱, sick=아픈=🤒, excited=신난`);

export const ENG_MID = [
  { id: '3-e-1', name: '알파벳', t: [
    T('4영01-02', '대문자 @의 소문자는?', abc((c, w) => `${up(c)}|${c}|${w.join('/')}|대문자 ${up(c)}의 소문자는 ${ye(c)}`)),
    T('4영02-02', '소문자 @의 대문자는?', abc((c, w) => `${c}|${up(c)}|${w.map(up).join('/')}|소문자 ${c}의 대문자는 ${ye(up(c))}`)),
    T('4영01-02', '알파벳 @의 대문자와 소문자를 바르게 짝 지은 것은?', `
      D|D d|D b/D p/D q|대문자 D의 소문자는 d예요.
      G|G g|G q/G j/G y|대문자 G의 소문자는 g예요.
      Q|Q q|Q p/Q g/Q o|대문자 Q의 소문자는 q예요.
      N|N n|N m/N h/N u|대문자 N의 소문자는 n이에요.
      R|R r|R n/R b/R p|대문자 R의 소문자는 r이에요.
      E|E e|E c/E a/E f|대문자 E의 소문자는 e예요.
      B|B b|B d/B p/B h|대문자 B의 소문자는 b예요.
      H|H h|H n/H k/H b|대문자 H의 소문자는 h예요.`),
    T('4영01-02', '알파벳 순서에서 빈칸에 올 글자는?\n@', `
      A - B - _|C|D/G/O|A, B, C 순서예요.
      D - E - _|F|G/H/B|D, E, F 순서예요.
      G - H - _|I|J/K/F|G, H, I 순서예요.
      J - _ - L|K|M/H/N|J, K, L 순서예요.
      M - _ - O|N|L/P/W|M, N, O 순서예요.
      P - _ - R|Q|O/S/T|P, Q, R 순서예요.
      _ - T - U|S|R/V/Z|S, T, U 순서예요.
      V - W - _|X|Y/Z/U|V, W, X 순서예요.
      X - Y - _|Z|S/W/A|X, Y, Z 순서예요.
      _ - F - G|E|D/H/C|E, F, G 순서예요.`),
    hear('4영01-01', '들은 알파벳은?', `
      A|A|H/E/R
      B|B|C/F/R
      C|C|G/K/O
      E|E|A/I/F
      F|F|S/P/H
      G|G|J/Q/O
      H|H|A/K/N
      I|I|E/Y/A
      J|J|G/K/I
      K|K|Q/C/J
      M|M|W/F/O
      O|O|U/Q/W
      Q|Q|K/O/G
      R|R|L/N/A
      U|U|V/Y/O
      W|W|M/V/U
      X|X|S/Z/K
      Y|Y|I/V/W`, '&, 이 글자의 이름을 말했어요.'),
  ] },
  { id: '3-e-2', name: '첫소리', t: [
    T('4영02-03', '빈칸에 들어갈 글자는?\n@', `
      🐶 _og|d|b/p/g|dog, 개예요.
      🐱 _at|c|s/t/m|cat, 고양이예요.
      🐟 _ish|f|p/t/w|fish, 물고기예요.
      🐻 _ear|b|d/p/g|bear, 곰이에요.
      🦁 _ion|l|r/n/m|lion, 사자예요.
      🍌 _anana|b|d/m/f|banana, 바나나예요.
      🍅 _omato|t|d/f/p|tomato, 토마토예요.
      ☀️ _un|s|r/c/z|sun, 해예요.
      🐷 _ig|p|b/f/d|pig, 돼지예요.
      🥛 _ilk|m|n/w/s|milk, 우유예요.
      👃 _ose|n|m/r/h|nose, 코예요.
      ✋ _and|h|s/l/b|hand, 손이에요.
      🤖 _obot|r|l/n/w|robot, 로봇이에요.
      👑 _ing|k|g/w/r|king, 왕이에요.
      🐐 _oat|g|b/c/d|goat, 염소예요.
      🦓 _ebra|z|s/x/j|zebra, 얼룩말이에요.`),
    T('4영01-04', '첫소리가 같은 낱말은?\n@', `
      dog|desk|pig/cat/hand|dog와 desk는 모두 d로 시작해요.
      cat|cup|sun/bag/lion|cat과 cup은 첫소리가 같아요.
      sun|six|red/map/pen|sun과 six는 모두 s로 시작해요.
      pen|pig|bed/dog/ten|pen과 pig는 모두 p로 시작해요.
      ball|bag|pen/doll/cap|ball과 bag은 모두 b로 시작해요.
      milk|moon|net/sun/book|milk와 moon은 모두 m으로 시작해요.
      ten|tiger|dish/pan/six|ten과 tiger는 모두 t로 시작해요.
      hat|hand|cat/foot/arm|hat과 hand는 모두 h로 시작해요.
      red|robot|bed/lion/nose|red와 robot은 모두 r로 시작해요.
      lion|leg|rabbit/nine/eye|lion과 leg는 모두 l로 시작해요.
      fish|foot|dish/pen/van|fish와 foot은 모두 f로 시작해요.
      nose|nine|rose/map/leg|nose와 nine은 모두 n으로 시작해요.`),
    T('4영01-04', '첫소리가 나머지와 다른 낱말은?', `
      |desk|ball/book/bus|desk는 d로 시작해요.
      |red|sun/sad/six|red는 r로 시작해요.
      |nose|milk/map/moon|nose는 n으로 시작해요.
      |lion|ten/tiger/two|lion은 l로 시작해요.
      |foot|hat/hand/house|foot은 f로 시작해요.
      |bear|pig/pen/pizza|bear는 b로 시작해요.`),
    hear('4영01-01', '첫 글자는 무엇일까요?', `
      dog|d|b/s/m
      cat|c|t/b/h
      sun|s|f/m/d
      milk|m|n/b/s
      ball|b|m/h/r
      fish|f|h/b/s
      hand|h|b/l/s
      lion|l|n/m/b
      tiger|t|k/b/s
      red|r|w/b/n
      nose|n|h/r/b
      pizza|p|t/k/s`),
    hear('4영01-01', '들은 낱말은?', `
      pen|pen|ten/pig/map
      cat|cat|hat/dog/cup
      dog|dog|doll/bag/sun
      bag|bag|bus/pig/bed
      red|red|bed/run/lion
      ten|ten|pen/two/top
      sun|sun|run/six/sad
      map|map|cap/milk/man`),
  ] },
  { id: '3-e-3', name: '그림 낱말', t: [picWord('4영01-05', FIRST), wordKo('4영01-05', FIRST), koWord('4영01-05', FIRST), hearKo('4영01-05', FIRST)] },
  { id: '3-e-4', name: '인사와 소개', t: [
    T('4영02-08', RE, `
      Hello!|Hi!|Goodbye!/Thank you./I'm sorry.|만나서 나누는 인사예요.
      How are you?|I'm fine, thank you.|I'm Minsu./I'm nine./It's a dog.|안부를 물으면 어떻게 지내는지 답해요.
      What's your name?|My name is Mina.|I'm ten years old./It's red./I'm fine.|이름을 물었어요.
      How old are you?|I'm ten years old.|I'm Jun./I'm happy./It's a book.|나이를 물었어요.
      Nice to meet you.|Nice to meet you, too.|You're welcome./Good night./I'm ten.|나도 만나서 반갑다고 답해요.
      Thank you.|You're welcome.|I'm sorry./Hello!/I'm nine.|고맙다는 말에 괜찮다고 답해요.
      I'm sorry.|That's okay.|You're welcome./Good morning./Thank you.|미안하다는 말에 괜찮다고 답해요.
      Goodbye!|See you!|Hello!/Thank you./I'm fine.|헤어질 때 나누는 인사예요.
      Who is this?|This is my friend, Jun.|I'm fine./It's blue./I'm nine.|누구인지 물었어요.
      Happy birthday!|Thank you!|Goodbye!/I'm sorry./Good night.|축하를 받으면 고맙다고 해요.`),
    T('4영01-05', WHEN, `
      아침에 선생님을 만났을 때|Good morning.|Good night./Goodbye./I'm sorry.
      잠자리에 들 때|Good night.|Good morning./Hello./Thank you.
      친구와 헤어질 때|Goodbye.|Hello./I'm sorry./Who is this?
      고마운 마음을 전할 때|Thank you.|I'm sorry./Goodbye./Good morning.
      친구 발을 밟았을 때|I'm sorry.|Thank you./Hello./Good night.
      처음 만난 사람에게|Nice to meet you.|See you tomorrow./Good night./I'm sorry.
      친구 이름이 궁금할 때|What's your name?|How old are you?/How are you?/What's this?
      친구 나이가 궁금할 때|How old are you?|What's your name?/How are you?/Who is this?
      친구 생일을 축하할 때|Happy birthday!|Good night!/I'm sorry!/See you!`, '“&” 하고 말해요.'),
    T('4영02-05', BL, `
      _ name is Sora.|My|I/You/Is|내 이름을 말할 때 My name is로 시작해요.
      I _ Jimin.|am|is/are/my|I 다음에는 am을 써요.
      This _ my friend.|is|am/are/my|This 다음에는 is를 써요.
      How _ are you? I'm nine.|old|name/nice/meet|나이를 물을 때 How old를 써요.
      Nice to _ you.|meet|name/old/good|만나서 반갑다는 말이에요.
      _ is this? She is my mom.|Who|What/How/My|누구인지 물을 때 Who를 써요.
      Good _, class. 아침 인사|morning|night/bye/name|아침 인사는 Good morning.이에요.
      I'm nine _ old.|years|name/friend/nice|나이는 years old를 붙여 말해요.`),
    hear('4영01-06', '알맞은 대답은?', `
      What's your name?|My name is Yuna.|I'm ten years old./I'm good./It's a cat.
      How are you?|I'm good, thank you.|I'm Tom./I'm nine./See you!
      How old are you?|I'm nine years old.|I'm fine./I'm Jun./It's red.
      Thank you.|You're welcome.|I'm sorry./Hello./Good night.
      Nice to meet you.|Nice to meet you, too.|Goodbye./I'm ten./That's okay.
      I'm sorry.|That's okay.|Thank you./Hello./You're welcome.`),
    hear('4영01-05', '언제 하는 말일까요?', `
      Good morning.|아침에 만났을 때|밤에 잘 때/미안할 때/고마울 때
      Good night.|밤에 잘 때|아침에 만났을 때/고마울 때/배고플 때
      Goodbye. See you.|헤어질 때|처음 만났을 때/미안할 때/고마울 때
      Thank you.|고마울 때|미안할 때/헤어질 때/잘 때
      I'm sorry.|미안할 때|고마울 때/생일일 때/아침에
      Happy birthday!|생일을 축하할 때|헤어질 때/잘 때/미안할 때`),
  ] },
  { id: '3-e-5', name: '물건 묻고 답하기', t: [
    T('4영02-04', "@\nWhat's this?", `
      ✏️|It's a pencil.|It's a book./It's a clock./It's a bag.|연필은 pencil이에요.
      📕|It's a book.|It's a ball./It's a cup./It's a pencil.|책은 book이에요.
      ⚽|It's a ball.|It's a bag./It's a doll./It's a book.|공은 ball이에요.
      🎒|It's a bag.|It's a cap./It's a box./It's a ball.|가방은 bag이에요.
      ☂️|It's an umbrella.|It's an apple./It's a hat./It's a chair.|우산은 umbrella예요.
      🍎|It's an apple.|It's an egg./It's a banana./It's a ball.|사과는 apple이에요.
      🚗|It's a car.|It's a cat./It's a bike./It's a bus.|자동차는 car예요.
      🚲|It's a bike.|It's a ball./It's a car./It's a kite.|자전거는 bike예요.
      🥚|It's an egg.|It's an ear./It's a ball./It's a cup.|달걀은 egg예요.
      🤖|It's a robot.|It's a rabbit./It's a doll./It's a dog.|로봇은 robot이에요.`),
    T('4영02-08', RE, `
      What's this?|It's a ruler.|Yes, I do./I'm nine./Thank you.|무엇인지 물으면 It's로 답해요.
      Is this a dog?|Yes, it is.|Yes, I am./Yes, I do./I'm a dog.|Is this로 물으면 it is로 답해요.
      Is this your bag?|No, it isn't.|No, I'm not./No, I don't./I'm sorry.|Is this로 물으면 it isn't로 답해요.
      Do you have a pen?|Yes, I do.|Yes, I am./It's a pen./Yes, it is.|Do you로 물으면 I do로 답해요.
      Do you have an eraser?|No, I don't.|No, it isn't./No, I'm not./It's a ruler.|Do you로 물으면 I don't로 답해요.
      Here you are.|Thank you.|I'm sorry./Goodbye./It's a pen.|물건을 받으면 고맙다고 해요.
      Whose cap is this?|It's my cap.|I'm fine./Yes, it is./It's a cup.|누구의 모자인지 물었어요.`),
    T('4영01-05', KO, `
      What's this?|이것은 뭐예요?|이 사람은 누구예요?/몇 살이에요?/어디에 있어요?
      It's a clock.|그것은 시계예요.|나는 시계가 있어요./시계가 없어요./시계를 좋아해요.
      Is this your pencil?|이거 네 연필이니?|연필이 있니?/연필은 어디 있니?/연필을 줄래?
      Do you have a ruler?|자를 가지고 있니?|이것은 자니?/자를 좋아하니?/자는 어디 있니?
      I have a robot.|나는 로봇이 있어요.|나는 로봇이에요./로봇을 봐요./로봇이 좋아요.
      It's not my bag.|내 가방이 아니에요.|내 가방이에요./가방이 있어요./가방이 커요.
      Here you are.|여기 있어요.|여기로 와요./어디 있어요?/여기는 학교예요.`, MEAN),
    T('4영02-05', BL, `
      It's _ apple.|an|a/am/is|a, e 같은 소리로 시작하면 an을 써요.
      It's _ banana.|a|an/am/is|banana 앞에는 a를 써요.
      Do you _ a pencil?|have|is/are/am|가지고 있는지 물을 때 have를 써요.
      _ this a book? Yes, it is.|Is|Do/Am/Are|Is this로 물었으니 it is로 답해요.
      It's _ bag. (내 가방)|my|I/me/you|내 것을 말할 때 my를 써요.
      What's this? _ a cap.|It's|I'm/You/This|무엇인지 답할 때 It's를 써요.`),
    hear('4영01-06', '말한 물건은?', `
      It's a pencil.|✏️ 연필|📕 책/⚽ 공/🎒 가방
      I have a ball.|⚽ 공|🚗 자동차/✏️ 연필/☂️ 우산
      Is this your umbrella?|☂️ 우산|🎒 가방/⏰ 시계/📕 책
      Do you have scissors?|✂️ 가위|✏️ 연필/⏰ 시계/⚽ 공
      It's my bag.|🎒 가방|📕 책/☂️ 우산/✂️ 가위
      What time is it? Look at the clock.|⏰ 시계|⚽ 공/📕 책/🚗 자동차
      I have a new book.|📕 책|✂️ 가위/🎒 가방/⚽ 공
      Look! It's a big car.|🚗 자동차|⏰ 시계/☂️ 우산/✏️ 연필`),
  ] },
  { id: '3-e-6', name: '숫자와 색', t: [
    T('4영01-05', '@\nHow many?', `
      🍎🍎🍎|three|two/four/five|사과가 3개, three예요.
      🐶🐶|two|three/one/ten|개가 2마리, two예요.
      🍌🍌🍌🍌|four|five/three/six|바나나가 4개, four예요.
      ⚽⚽⚽⚽⚽|five|four/six/nine|공이 5개, five예요.
      🐟🐟🐟🐟🐟🐟|six|seven/five/eight|물고기가 6마리, six예요.
      ⭐⭐⭐⭐⭐⭐⭐|seven|six/eight/nine|별이 7개, seven이에요.
      🐱🐱🐱🐱🐱🐱🐱🐱|eight|seven/nine/six|고양이가 8마리, eight예요.
      🥕🥕🥕🥕🥕🥕🥕🥕🥕|nine|ten/eight/seven|당근이 9개, nine이에요.`),
    wordKo('4영01-05', NUM), koWord('4영01-05', COL), wordKo('4영01-05', COL),
    T('4영02-04', 'What color is it?\n@', `
      바나나 🍌|It's yellow.|It's blue./It's black./It's green.|바나나는 노란색, yellow예요.
      토마토 🍅|It's red.|It's white./It's blue./It's pink.|토마토는 빨간색, red예요.
      맑은 하늘|It's blue.|It's red./It's brown./It's black.|맑은 하늘은 파란색, blue예요.
      눈 ❄️|It's white.|It's black./It's red./It's orange.|눈은 흰색, white예요.
      개구리 🐸|It's green.|It's red./It's pink./It's white.|개구리는 초록색, green이에요.
      당근 🥕|It's orange.|It's purple./It's blue./It's black.|당근은 주황색, orange예요.
      초콜릿 🍫|It's brown.|It's blue./It's green./It's pink.|초콜릿은 갈색, brown이에요.
      포도 🍇|It's purple.|It's yellow./It's orange./It's white.|포도는 보라색, purple이에요.`),
    T('4영01-05', 'What number is it?\n@', `
      two + one|three|four/two/five|2 더하기 1은 3, three예요.
      five + five|ten|nine/eleven/five|5 더하기 5는 10, ten이에요.
      four + two|six|five/seven/eight|4 더하기 2는 6, six예요.
      six + one|seven|six/eight/nine|6 더하기 1은 7, seven이에요.
      four + four|eight|six/nine/ten|4 더하기 4는 8, eight예요.
      ten + two|twelve|eleven/ten/nine|10 더하기 2는 12, twelve예요.`),
    hearWord('4영01-01', NUM),
    hear('4영01-06', '알맞은 그림은?', `
      Three apples|🍎🍎🍎|🍎🍎/🍌🍌🍌/🍎🍎🍎🍎
      Two dogs|🐶🐶|🐶🐶🐶/🐱🐱/🐶
      Four fish|🐟🐟🐟🐟|🐟🐟🐟/🐦🐦🐦🐦/🐟🐟
      Five balls|⚽⚽⚽⚽⚽|⚽⚽⚽/🍎🍎🍎🍎🍎/⚽⚽
      Three cats|🐱🐱🐱|🐶🐶🐶/🐱🐱/🐱🐱🐱🐱
      Two bananas|🍌🍌|🍌🍌🍌/🍎🍎/🍌`),
  ] },
  { id: '3-e-7', name: '좋아하는 것과 할 수 있는 것', t: [
    T('4영02-08', RE, `
      Do you like pizza?|Yes, I do.|Yes, I am./Yes, I can./It's pizza.|Do you로 물으면 I do로 답해요.
      Do you like carrots?|No, I don't.|No, I can't./No, it isn't./No, I'm not.|Do you로 물으면 I don't로 답해요.
      Can you swim?|Yes, I can.|Yes, I do./Yes, I am./Yes, it is.|Can you로 물으면 I can으로 답해요.
      Can you fly?|No, I can't.|No, I don't./No, it isn't./No, I'm not.|Can you로 물으면 I can't로 답해요.
      I like chicken. How about you?|I like chicken, too.|I'm fine, too./I'm ten./It's a chicken.|How about you?는 너는 어떠냐고 묻는 말이에요.
      What do you like?|I like apples.|I can swim./Yes, I do./It's an apple.|무엇을 좋아하는지 물었어요.
      Do you want some milk?|Yes, please.|Yes, I can./I'm milk./Goodbye.|권하는 말에 Yes, please.로 답해요.`),
    T('4영01-05', KO, `
      I like apples.|나는 사과를 좋아해요.|나는 사과가 있어요./사과가 아니에요./사과를 주세요.
      I don't like carrots.|당근을 안 좋아해요.|당근이 없어요./당근을 좋아해요./당근을 못 먹어요.
      I can swim.|나는 수영할 수 있어요.|나는 수영을 못 해요./수영을 좋아해요./수영해요?
      I can't ski.|나는 스키를 못 타요.|스키를 탈 수 있어요./스키가 없어요./스키를 싫어해요.
      Can you jump?|너는 뛸 수 있니?|너는 뛰었니?/너는 뛰고 싶니?/뛰지 마.
      Do you like dogs?|너는 개를 좋아하니?|너는 개가 있니?/이것은 개니?/개는 어디 있니?
      I want some water.|물을 좀 마시고 싶어요.|물을 싫어해요./물이 차가워요./물이 있어요.
      She can sing.|그녀는 노래할 수 있어요.|그녀는 노래해요?/그녀는 가수예요./그는 춤을 춰요.`, MEAN),
    T('4영02-05', BL, `
      I _ like milk. (안 좋아해요)|don't|not/no/isn't|안 좋아한다고 할 때 don't like를 써요.
      _ you like bananas?|Do|Are/Is/Am|좋아하는지 물을 때 Do you like를 써요.
      _ you skate? Yes, I can.|Can|Do/Are/Is|I can으로 답했으니 Can으로 물어요.
      Birds can _.|fly|read/cook/drive|새는 날 수 있어요.
      Fish can _.|swim|walk/sing/run|물고기는 헤엄칠 수 있어요.
      I can _ a bike.|ride|sing/swim/read|자전거를 탈 때 ride를 써요.
      I can _ the piano.|play|ride/eat/read|피아노를 칠 때 play를 써요.
      I like _. 🍎|apples|bananas/dogs/books|사과는 apple이에요.`),
    T('4영02-04', '그림에 맞는 말은?\n@', `
      🏊|I can swim.|I can ski./I can sing./I can cook.|수영은 swim이에요.
      🚴|I can ride a bike.|I can drive a car./I can swim./I can fly.|자전거를 타는 것은 ride a bike예요.
      ⛷️|I can ski.|I can swim./I can read./I can dance.|스키를 타는 것은 ski예요.
      🎤|I can sing.|I can cook./I can run./I can draw.|노래하는 것은 sing이에요.
      💃|I can dance.|I can swim./I can read./I can sleep.|춤추는 것은 dance예요.
      🍳|I can cook.|I can sing./I can ski./I can fly.|요리하는 것은 cook이에요.`),
    hear('4영01-06', '좋아하는 것은?', `
      I like pizza.|피자|치킨/사과/우유
      I don't like milk. I like water.|물|우유/주스/빵
      I like dogs. I don't like cats.|개|고양이/새/토끼
      Do you like apples? - No, I like grapes.|포도|사과/바나나/당근
      I like soccer very much.|축구|야구/수영/노래
      I like red. I don't like blue.|빨간색|파란색/노란색/검은색`),
    hear('4영01-06', '할 수 있는 것은?', `
      I can swim.|수영하기|노래하기/스키 타기/요리하기
      I can't ski. I can skate.|스케이트 타기|스키 타기/수영하기/춤추기
      Can you sing? - No, but I can dance.|춤추기|노래하기/그리기/달리기
      I can ride a bike.|자전거 타기|자동차 운전하기/수영하기/요리하기
      Look! I can jump high.|높이 뛰기|빨리 달리기/노래하기/수영하기
      I can cook. It's fun.|요리하기|책 읽기/춤추기/그리기`),
  ] },
  { id: '3-e-8', name: '교실에서 쓰는 말', t: [
    T('4영02-06', KO, `
      Stand up.|일어나세요.|앉으세요./손을 드세요./문을 여세요.
      Sit down.|앉으세요.|일어나세요./뛰세요./조용히 하세요.
      Open your book.|책을 펴세요.|책을 덮으세요./책을 주세요./책을 찾으세요.
      Close the door.|문을 닫으세요.|문을 여세요./창문을 닦으세요./밖으로 나가세요.
      Be quiet.|조용히 하세요.|크게 말하세요./빨리 하세요./손을 씻으세요.
      Listen.|들으세요.|보세요./쓰세요./말하세요.
      Look at the board.|칠판을 보세요.|칠판을 지우세요./책을 보세요./칠판에 쓰세요.
      Raise your hand.|손을 드세요.|손을 씻으세요./손을 내리세요./손뼉을 치세요.
      Wash your hands.|손을 씻으세요.|손을 드세요./손을 흔드세요./얼굴을 씻으세요.
      Don't run.|뛰지 마세요.|뛰세요./걷지 마세요./앉지 마세요.
      Come here.|이리 오세요.|저리 가세요./여기 앉으세요./기다리세요.
      Line up, please.|줄을 서세요.|선을 그으세요./자리에 앉으세요./손을 드세요.`, MEAN),
    T('4영02-06', WHEN, `
      친구들이 너무 시끄러울 때|Be quiet, please.|Stand up./Open the door./Come here.
      복도에서 뛰는 친구에게|Don't run.|Run fast!/Sit down./Don't eat.
      밥 먹기 전에 동생에게|Wash your hands.|Open your book./Line up./Close the door.
      교실이 더워서 창문을 열 때|Open the window, please.|Close the window, please./Stand up, please./Listen, please.
      책을 펴자고 할 때|Open your book.|Close your eyes./Wash your hands./Don't talk.
      친구를 가까이 부를 때|Come here.|Go away./Sit down./Be quiet.
      찻길에서 친구를 멈추게 할 때|Stop!|Go!/Jump!/Dance!`, '“&” 하고 말해요.'),
    T('4영02-06', BL, `
      _ down, please. (앉으세요)|Sit|Stand/Go/Look|앉으라고 할 때 Sit down.이에요.
      _ up, please. (일어나세요)|Stand|Sit/Open/Close|일어나라고 할 때 Stand up.이에요.
      _ run. (뛰지 마세요)|Don't|Not/No/Can't|하지 말라고 할 때 Don't를 써요.
      Close the _. 🚪|door|book/hand/desk|문은 door예요.
      Open your _. 📕|book|bag/door/eyes|책은 book이에요.
      _ at the picture. (그림을 보세요)|Look|Listen/Eat/Read|보라고 할 때 Look at을 써요.
      Be _. (조용히 하세요)|quiet|happy/fast/tall|조용한은 quiet예요.
      Wash your _. ✋|hands|book/door/bag|손은 hand예요.`),
    T('4영02-06', '반대로 하라는 말은?\n“@”', `
      Stand up.|Sit down.|Come here./Be quiet./Look up.|일어나다와 앉다는 반대예요.
      Open the door.|Close the door.|Look at the door./Wash the door./Open the box.|열다와 닫다는 반대예요.
      Run.|Don't run.|Run fast./Let's run./Run here.|Don't를 붙이면 하지 말라는 말이에요.
      Turn on the light.|Turn off the light.|Look at the light./Get the light./Open the light.|켜다는 turn on, 끄다는 turn off예요.
      Go.|Stop.|Run./Walk./Jump.|가다와 멈추다는 반대예요.
      Look up.|Look down.|Look at me./Stand up./Sit here.|위와 아래는 up과 down이에요.`),
    hear('4영01-05', '어떻게 해야 할까요?', `
      Stand up, please.|일어난다|앉는다/손을 든다/문을 연다
      Sit down, please.|앉는다|일어난다/뛴다/손뼉을 친다
      Open your book.|책을 편다|책을 덮는다/문을 연다/노래한다
      Close your eyes.|눈을 감는다|눈을 뜬다/입을 다문다/문을 닫는다
      Raise your hand.|손을 든다|손을 씻는다/일어난다/발을 구른다
      Be quiet, please.|조용히 한다|크게 말한다/빨리 걷는다/책을 편다
      Clap your hands.|손뼉을 친다|손을 씻는다/손을 든다/춤을 춘다
      Don't run. Walk.|걷는다|뛴다/앉는다/멈춰 선다
      Touch your nose.|코를 만진다|귀를 만진다/입을 가린다/손을 든다
      Look at the board.|칠판을 본다|책을 본다/창문을 연다/친구를 본다`),
  ] },
  { id: '4-e-1', name: '소리와 철자', t: [
    T('4영02-03', '빈칸에 들어갈 글자는?\n@', `
      🐱 c_t|a|u/o/i|cat, 고양이예요.
      🐷 p_g|i|e/a/u|pig, 돼지예요.
      🐶 d_g|o|i/u/e|dog, 개예요.
      ☀️ s_n|u|a/i/e|sun, 해예요.
      🛏️ b_d|e|a/i/u|bed, 침대예요.
      🚌 b_s|u|a/e/o|bus, 버스예요.
      📦 b_x|o|a/e/u|box, 상자예요.
      🥚 _gg|e|a/i/o|egg, 달걀이에요.
      🗺️ m_p|a|o/u/i|map, 지도예요.
      🖊️ p_n|e|u/o/y|pen, 펜이에요.`),
    T('4영02-03', '빈칸에 들어갈 글자는?\n@', `
      🐟 fi_|sh|ch/th/ck|fish, 물고기예요.
      🐑 _eep|sh|ch/th/s|sheep, 양이에요.
      🧀 _eese|ch|sh/th/k|cheese, 치즈예요.
      _air (의자)|ch|sh/th/t|chair, 의자예요.
      🦆 du_|ck|sh/ch/th|duck, 오리예요.
      🌳 _ee|tr|dr/th/ch|tree, 나무예요.
      ⭐ _ar|st|sh/sk/th|star, 별이에요.
      🐸 _og|fr|fl/pr/dr|frog, 개구리예요.
      🌙 m_n|oo|ee/ea/ou|moon, 달이에요.
      📕 b_k|oo|ee/oa/ea|book, 책이에요.`),
    T('4영01-04', '끝소리가 같은 낱말은?\n@', `
      cat|hat|cap/car/cut|cat과 hat은 -at으로 끝나요.
      dog|frog|duck/doll/dig|dog와 frog는 -og로 끝나요.
      pen|ten|pan/pet/pig|pen과 ten은 -en으로 끝나요.
      cake|lake|cat/kick/cook|cake와 lake는 -ake로 끝나요.
      king|ring|kind/kick/kid|king과 ring은 -ing로 끝나요.
      ball|tall|bell/bag/doll|ball과 tall은 -all로 끝나요.
      sun|run|sad/sit/six|sun과 run은 -un으로 끝나요.
      night|light|nine/late/nice|night와 light는 -ight로 끝나요.
      red|bed|bad/rod/rat|red와 bed는 -ed로 끝나요.
      map|cap|mop/man/cup|map과 cap은 -ap로 끝나요.`),
    T('4영01-04', '한 글자를 바꾸면?\n@', `
      cat의 c를 h로|hat|hot/cut/hit|h와 at을 합치면 hat이에요.
      pig의 p를 b로|big|bag/bug/pin|b와 ig를 합치면 big이에요.
      dog의 d를 l로|log|leg/lot/dig|l과 og를 합치면 log예요.
      sun의 s를 r로|run|ran/sit/fun|r과 un을 합치면 run이에요.
      ten의 t를 p로|pen|pan/pin/tea|p와 en을 합치면 pen이에요.
      map의 m을 c로|cap|cup/man/mop|c와 ap를 합치면 cap이에요.
      cake의 c를 l로|lake|like/cook/late|l과 ake를 합치면 lake예요.
      book의 b를 c로|cook|cool/back/cake|c와 ook을 합치면 cook이에요.
      red의 r을 b로|bed|bad/rod/bee|b와 ed를 합치면 bed예요.`),
    hear('4영01-04', '들은 낱말은?', `
      hat|hat|cat/hot/hand
      ship|ship|shop/chip/fish
      cake|cake|lake/cook/cat
      three|three|tree/two/ten
      cup|cup|cap/bus/cut
      bed|bed|red/bird/bell
      duck|duck|dog/desk/truck
      moon|moon|mouse/noon/milk
      chair|chair|cheese/hair/shoes
      fish|fish|dish/five/foot`),
    hear('4영01-01', '끝소리가 같은 낱말은?', `
      cat|hat|cup/dog/pen
      ten|pen|two/tan/tie
      ball|tall|bed/big/bus
      cake|lake|cup/cook/kid
      king|ring|kite/kick/pig
      sun|run|sit/dog/map`),
  ] },
  { id: '4-e-2', name: '가족과 학교 낱말', t: [
    wordKo('4영01-05', FAMILY), koWord('4영01-05', FAMILY),
    T('4영02-08', RE, `
      Who is she?|She's my sister.|He's my brother./It's a sister./I'm fine.|she로 물으면 She's로 답해요.
      Who is he?|He's my grandfather.|She's my mom./It's my dog./I'm nine.|he로 물으면 He's로 답해요.
      Is she your teacher?|Yes, she is.|Yes, he is./Yes, I am./Yes, I do.|she로 물으면 she is로 답해요.
      Is he tall?|No, he isn't.|No, she isn't./No, I don't./No, I can't.|he로 물으면 he isn't로 답해요.
      Do you have a brother?|Yes, I have one brother.|Yes, he is./He's tall./I'm a brother.|남자 형제가 있는지 물었어요.
      What's your favorite subject?|I like science.|I'm a student./It's Monday./She's my mom.|좋아하는 과목을 물었어요.
      Where is the library?|It's on the second floor.|It's a book./I like books./Yes, it is.|도서관이 어디인지 물었어요.`),
    T('4영02-05', BL, `
      This is my dad. _ is tall.|He|She/It/I|남자 한 명은 he로 말해요.
      This is my mom. _ is kind.|She|He/It/You|여자 한 명은 she로 말해요.
      My father's father is my _.|grandfather|brother/uncle/son|아버지의 아버지는 할아버지예요.
      My mother's sister is my _.|aunt|uncle/daughter/father|어머니의 여자 형제는 이모예요.
      She _ long hair.|has|have/is/am|she 다음에는 has를 써요.
      We read books in the _.|library|pool/bathroom/kitchen|책을 읽는 곳은 도서관이에요.
      A _ teaches students.|teacher|student/son/baby|학생을 가르치는 사람은 선생님이에요.`),
    hearKo('4영01-05', FAMILY),
    hear('4영01-06', '누구를 소개하나요?', `
      This is my grandmother.|할머니|어머니/할아버지/언니
      He's my uncle. He's funny.|삼촌|아버지/형/할아버지
      Who is she? - She's my sister.|여자 형제|어머니/이모/친구
      This is my brother, Jun.|남자 형제|삼촌/친구/아버지
      She's my math teacher.|수학 선생님|과학 선생님/음악 선생님/어머니
      This is my friend. Her name is Amy.|친구|동생/이모/선생님`),
  ] },
  { id: '4-e-3', name: '시각과 요일', t: [
    T('4영01-05', 'What time is it?\n@', `
      7:00|It's seven o'clock.|It's six o'clock./It's nine o'clock./It's one o'clock.
      3:00|It's three o'clock.|It's five o'clock./It's two o'clock./It's ten o'clock.
      12:00|It's twelve o'clock.|It's two o'clock./It's eleven o'clock./It's one o'clock.
      8:30|It's eight thirty.|It's eight o'clock./It's three thirty./It's nine thirty.
      6:30|It's six thirty.|It's six o'clock./It's seven thirty./It's three thirty.
      9:10|It's nine ten.|It's ten nine./It's nine thirty./It's nine o'clock.
      2:20|It's two twenty.|It's two twelve./It's twelve twenty./It's ten twenty.
      10:50|It's ten fifty.|It's ten fifteen./It's five ten./It's ten five.
      11:40|It's eleven forty.|It's eleven four./It's four eleven./It's eleven fourteen.
      4:15|It's four fifteen.|It's four fifty./It's four five./It's five fourteen.`, '시와 분을 차례로 말해서 “&” 하고 답해요.'),
    wordKo('4영01-05', DAYS), koWord('4영01-05', DAYS),
    T('4영01-05', '빈칸에 올 요일은?\n@', `
      Monday - _ - Wednesday|Tuesday|Thursday/Sunday/Friday|월, 화, 수 순서예요.
      Thursday - _ - Saturday|Friday|Monday/Sunday/Tuesday|목, 금, 토 순서예요.
      Saturday - _ - Monday|Sunday|Friday/Tuesday/Thursday|토, 일, 월 순서예요.
      Wednesday - _ - Friday|Thursday|Tuesday/Monday/Saturday|수, 목, 금 순서예요.
      Friday - _ - Sunday|Saturday|Monday/Wednesday/Thursday|금, 토, 일 순서예요.
      Sunday - _ - Tuesday|Monday|Friday/Wednesday/Saturday|일, 월, 화 순서예요.`),
    T('4영02-08', RE, `
      What time is it?|It's two thirty.|It's Monday./It's sunny./It's a clock.|시각을 물었어요.
      What day is it today?|It's Friday.|It's five o'clock./It's cold./It's lunch.|요일을 물었어요.
      It's twelve o'clock.|It's time for lunch.|It's time for bed./It's Sunday./Good night.|낮 12시쯤은 점심 먹을 때예요.
      It's ten p.m. Go to bed.|Okay. Good night.|Good morning./It's lunchtime./It's Monday.|밤에 자러 가라는 말이에요.
      It's eight a.m. Time for school!|Okay. Let's go.|Good night./It's Sunday./Go to bed.|학교 갈 때라는 말이에요.`),
    T('4영02-05', BL, `
      It's time _ school.|for|at/on/and|무엇을 할 때인지 말할 때 time for를 써요.
      What _ is it? It's five.|time|day/color/name|시각을 물을 때 What time을 써요.
      What _ is it? It's Sunday.|day|time/color/old|요일을 물을 때 What day를 써요.
      It's seven _. (7:00)|o'clock|thirty/time/day|딱 맞는 시각에 o'clock을 붙여요.
      It's time for _. (아침 식사)|breakfast|dinner/bed/school|아침 식사는 breakfast예요.
      It's time for _. (저녁 식사)|dinner|breakfast/lunch/school|저녁 식사는 dinner예요.`),
    hear('4영01-06', '몇 시인가요?', `
      It's seven o'clock.|7:00|6:00/7:30/11:00
      It's nine thirty.|9:30|9:13/5:30/9:00
      It's two twenty.|2:20|2:12/10:20/2:50
      It's four o'clock.|4:00|5:00/4:40/14:40
      What time is it? - It's ten ten.|10:10|10:02/12:10/10:30
      It's eleven thirty.|11:30|11:13/7:30/12:30
      It's twelve o'clock.|12:00|2:00/12:20/11:00
      It's six forty.|6:40|6:14/4:16/6:04`),
    hear('4영01-06', '무슨 요일인가요?', `
      It's Monday.|월요일|일요일/화요일/금요일
      Today is Tuesday.|화요일|목요일/월요일/토요일
      What day is it? - It's Friday.|금요일|수요일/토요일/월요일
      It's Sunday today.|일요일|토요일/월요일/목요일
      It's Wednesday.|수요일|목요일/화요일/금요일`),
  ] },
  { id: '4-e-4', name: '날씨', t: [
    wordKo('4영01-05', SKY), picWord('4영01-05', SKY), koWord('4영01-05', SKY),
    T('4영02-08', RE, `
      How's the weather?|It's sunny.|I'm fine./It's Monday./It's two o'clock.|날씨를 물었어요.
      It's raining. Take your umbrella.|Okay, thank you.|It's Sunday./I'm sorry./It's hot.|우산을 챙기라는 말이에요.
      It's sunny. Let's play outside.|Sounds good!|It's a sun./It's five./Good night.|밖에서 놀자는 말이에요.
      It's very cold.|Put on your coat.|Put on your swimsuit./Let's go swimming./It's summer.|추우면 외투를 입어요.
      It's hot today.|Let's go swimming.|Put on your gloves./Put on your coat./Let's make a snowman.|더울 때는 수영하러 가기 좋아요.`),
    T('4영01-05', '알맞은 낱말은?\n@', `
      It's _. I need an umbrella.|raining|sunny/hot/warm|비가 오면 우산이 필요해요.
      It's _. Let's make a snowman.|snowing|raining/hot/sunny|눈사람은 눈이 올 때 만들어요.
      It's _. Let's fly a kite.|windy|hot/rainy/snowy|연은 바람이 불 때 날려요.
      It's _ in summer.|hot|cold/snowy/cool|여름은 더워요.
      It's _ in winter. I need a coat.|cold|hot/warm/sunny|겨울은 추워요.
      It's _. I want ice cream.|hot|cold/snowy/rainy|더워서 아이스크림을 먹고 싶어요.
      It's _. Put on your gloves.|cold|hot/warm/sunny|추우면 장갑을 껴요.`),
    T('4영01-05', KO, `
      How's the weather?|날씨가 어때요?|기분이 어때요?/몇 시예요?/어디 가요?
      It's snowing.|눈이 와요.|비가 와요./바람이 불어요./추워요.
      It's not cold.|춥지 않아요.|추워요./덥지 않아요./더워요.
      Put on your hat.|모자를 쓰세요.|모자를 벗으세요./모자를 사세요./모자를 주세요.
      Take your umbrella.|우산을 가져가세요.|우산을 접으세요./우산을 사세요./우산이 있어요.
      It's cloudy and windy.|흐리고 바람이 불어요.|맑고 따뜻해요./비가 오고 추워요./흐리고 비가 와요.`, MEAN),
    hear('4영01-06', '날씨는 어떤가요?', `
      It's sunny today.|☀️ 맑음|☁️ 흐림/🌧️ 비/🌨️ 눈
      It's raining. Take your umbrella.|🌧️ 비|☀️ 맑음/🌨️ 눈/☁️ 흐림
      Look! It's snowing.|🌨️ 눈|🌧️ 비/☀️ 맑음/☁️ 흐림
      It's cloudy.|☁️ 흐림|☀️ 맑음/🌧️ 비/🌨️ 눈
      How's the weather? - It's sunny and hot.|맑고 더움|흐리고 추움/비가 오고 추움/맑고 추움
      It's windy and cold.|바람 불고 추움|맑고 더움/눈이 오고 추움/흐리고 더움`),
    hear('4영01-06', '무엇을 하라고 하나요?', `
      It's cold. Put on your coat.|외투 입기|모자 벗기/우산 쓰기/수영하기
      It's raining. Take your umbrella.|우산 가져가기|장갑 끼기/외투 벗기/밖에서 놀기
      It's sunny. Put on your hat.|모자 쓰기|장화 신기/우산 쓰기/장갑 끼기
      It's snowing. Put on your gloves.|장갑 끼기|모자 벗기/우산 접기/수영하기`),
  ] },
  { id: '4-e-5', name: '물건의 위치', t: [
    T('4영02-05', BL, `
      The ball is _ the box. (상자 안)|in|on/under/at|안에 있을 때 in을 써요.
      The cat is _ the chair. (의자 위)|on|in/under/to|위에 있을 때 on을 써요.
      The dog is _ the table. (탁자 아래)|under|on/in/up|아래에 있을 때 under를 써요.
      The book is _ the desk. (책상 위)|on|under/in/for|위에 있을 때 on을 써요.
      The shoes are _ the bed. (침대 아래)|under|in/on/at|아래에 있을 때 under를 써요.
      The pencil is _ the bag. (가방 안)|in|on/under/to|안에 있을 때 in을 써요.
      The bag is _ the desk. (책상 옆)|by|in/on/under|옆에 있을 때 by를 써요.
      _ is my cap? It's on the bed.|Where|Who/What/How|어디 있는지 물을 때 Where를 써요.
      Where _ my shoes?|are|is/am/do|shoes는 여러 개라서 are를 써요.`),
    T('4영01-05', KO, `
      Where is my bag?|내 가방 어디 있어요?|누구 가방이에요?/가방이 뭐예요?/가방이 커요?
      It's on the desk.|책상 위에 있어요.|책상 아래에 있어요./책상 안에 있어요./책상 옆에 있어요.
      It's under the chair.|의자 아래에 있어요.|의자 위에 있어요./의자 옆에 있어요./의자가 없어요.
      It's in the box.|상자 안에 있어요.|상자 위에 있어요./상자 아래에 있어요./상자가 커요.
      It's by the door.|문 옆에 있어요.|문 위에 있어요./문 아래에 있어요./문을 닫아요.
      Is it in your bag?|네 가방 안에 있니?|네 가방이니?/가방 위에 있니?/가방을 샀니?
      Look under the bed.|침대 아래를 봐요.|침대 위를 봐요./침대에 누워요./침대를 사요.`, MEAN),
    T('4영02-08', RE, `
      Where is my cap?|It's on the chair.|It's my cap./Yes, it is./It's blue.|어디 있는지 물었어요.
      Where are my socks?|They're under the bed.|It's under the bed./They're red./Yes, they are.|socks는 여러 개라서 They're로 답해요.
      Is it in the box?|No, it isn't.|No, I don't./No, I can't./It's a box.|Is it으로 물으면 it isn't로 답해요.
      I can't find my book.|Look on the desk.|Read the book./I like books./It's a desk.|찾아볼 곳을 알려 줘요.
      Here it is! It's in your bag.|Oh, thank you.|I'm sorry./Goodbye./It's a bag.|찾아 주면 고맙다고 해요.
      Where is the cat?|It's under the table.|It's a cat./It's white./I like cats.|고양이가 어디 있는지 물었어요.`),
    T('4영01-07', '@', `
      My cap is on the bed. My bag is on the desk.~모자는 어디에?|침대 위|책상 위/침대 아래/가방 안|on the bed는 침대 위라는 뜻이에요.
      The dog is under the tree. The cat is on the box.~고양이는 어디에?|상자 위|나무 아래/상자 안/나무 위|고양이는 on the box, 상자 위에 있어요.
      The ball is in the box. The doll is by the box.~공은 어디에?|상자 안|상자 옆/상자 위/상자 아래|공은 in the box, 인형은 by the box예요.
      My pen is in the bag. My book is on the chair.~책은 어디에?|의자 위|가방 안/의자 아래/책상 위|책은 on the chair, 의자 위에 있어요.
      Mom is in the kitchen. Dad is in the garden.~아빠는 어디에?|정원|부엌/방/학교|아빠는 garden, 정원에 있어요.
      The red cup is on the table. The blue cup is in the box.~파란 컵은 어디에?|상자 안|탁자 위/탁자 아래/상자 옆|빨간 컵은 탁자 위, 파란 컵은 상자 안에 있어요.`),
    hear('4영01-06', '어디에 있나요?', `
      Where is my cap? - It's on the desk.|책상 위|책상 아래/의자 위/가방 안
      The cat is under the bed.|침대 아래|침대 위/의자 아래/상자 안
      It's in the box.|상자 안|상자 위/상자 아래/가방 안
      Your bag is by the door.|문 옆|문 위/침대 옆/책상 아래
      My socks are under the chair.|의자 아래|의자 위/침대 아래/상자 안
      The ball is in the car.|차 안|차 위/차 아래/상자 안
      The book is on the bed.|침대 위|책상 위/침대 아래/의자 위
      Where are my shoes? - They're by the desk.|책상 옆|책상 위/문 옆/침대 아래`),
  ] },
  { id: '4-e-6', name: '지금 하는 일', t: [
    T('4영02-04', 'What are you doing?\n@', `
      📖|I'm reading a book.|I'm cooking./I'm sleeping./I'm singing.|책을 읽고 있어요.
      🏃|I'm running.|I'm swimming./I'm eating./I'm reading.|달리고 있어요.
      🏊|I'm swimming.|I'm running./I'm cooking./I'm dancing.|수영하고 있어요.
      🎤|I'm singing.|I'm sleeping./I'm drawing./I'm eating.|노래하고 있어요.
      😴|I'm sleeping.|I'm dancing./I'm cooking./I'm running.|자고 있어요.
      🍳|I'm cooking.|I'm reading./I'm singing./I'm swimming.|요리하고 있어요.
      🎨|I'm drawing.|I'm running./I'm eating./I'm sleeping.|그림을 그리고 있어요.
      💃|I'm dancing.|I'm reading./I'm writing./I'm sleeping.|춤추고 있어요.
      📺|I'm watching TV.|I'm washing hands./I'm cooking./I'm running.|텔레비전을 보고 있어요.
      ⚽|I'm playing soccer.|I'm playing the piano./I'm reading./I'm eating.|축구를 하고 있어요.`),
    T('4영02-05', BL, `
      I'm _ a book.|reading|read/reads/to read|지금 하는 일은 -ing를 붙여 말해요.
      She is _ lunch.|eating|eat/eats/to eat|지금 하는 일은 -ing를 붙여 말해요.
      He _ sleeping.|is|am/are/do|he 다음에는 is를 써요.
      They _ playing soccer.|are|is/am/do|they 다음에는 are를 써요.
      What _ you doing?|are|is/am/do|you 다음에는 are를 써요.
      I _ making a robot.|am|is/are/do|I 다음에는 am을 써요.
      I'm _ TV.|watching|reading/eating/playing|텔레비전을 볼 때 watch를 써요.
      She is _ the piano.|playing|riding/eating/reading|피아노를 칠 때 play를 써요.
      He is _ a bike.|riding|reading/singing/cooking|자전거를 탈 때 ride를 써요.`),
    T('4영02-08', RE, `
      What are you doing?|I'm making a cake.|I like cake./Yes, I am./I can cook.|지금 하는 일을 물었어요.
      What is he doing?|He's washing the car.|She's cooking./I'm running./He's my dad.|he로 물으면 He's로 답해요.
      What is she doing?|She's drawing a cat.|He's drawing./It's a cat./I'm drawing.|she로 물으면 She's로 답해요.
      Are you sleeping?|No, I'm not.|No, he isn't./No, I don't./No, I can't.|Are you로 물으면 I'm not으로 답해요.
      Is he studying?|Yes, he is.|Yes, I am./Yes, he can./Yes, she is.|Is he로 물으면 he is로 답해요.
      Can you help me?|Sorry, I'm cooking now.|Good morning./It's a cook./I can swim.|지금 바쁜 까닭을 말해요.`),
    T('4영01-05', KO, `
      I'm doing my homework.|나는 숙제하고 있어요.|나는 숙제가 없어요./숙제를 다 했어요./숙제가 어려워요.
      He is washing his hands.|그는 손을 씻고 있어요.|그는 손을 들었어요./그는 손이 커요./그는 세수를 해요.
      She is writing a letter.|그녀는 편지를 써요.|그녀는 편지를 읽어요./그녀는 책을 사요./그녀는 그림을 그려요.
      We are cleaning the room.|우리는 방을 치워요.|우리는 방에서 자요./우리는 방이 있어요./우리는 놀고 있어요.
      Dad is making dinner.|아빠가 저녁을 만들어요.|아빠가 저녁을 먹어요./아빠가 점심을 사요./아빠가 청소해요.
      I'm listening to music.|나는 음악을 듣고 있어요.|나는 노래하고 있어요./나는 피아노를 쳐요./나는 춤을 춰요.`, MEAN),
    hear('4영01-06', '무엇을 하고 있나요?', `
      I'm reading a book.|책 읽기|요리하기/잠자기/노래하기
      She is singing.|노래하기|춤추기/수영하기/그림 그리기
      He is swimming in the pool.|수영하기|달리기/낚시하기/씻기
      What are you doing? - I'm cooking.|요리하기|청소하기/책 읽기/공부하기
      They are playing soccer.|축구하기|야구하기/농구하기/수영하기
      Mom is watching TV.|텔레비전 보기|전화하기/설거지하기/잠자기
      I'm drawing a tiger.|그림 그리기|글씨 쓰기/사진 찍기/동물 보기
      Are you studying? - No, I'm playing games.|게임하기|공부하기/잠자기/노래하기`),
  ] },
  { id: '4-e-7', name: '함께 하자고 말하기', t: [
    T('4영02-08', RE, `
      Let's play soccer.|Sounds good.|I'm soccer./It's a ball./Good night.|좋다고 답하는 말이에요.
      Let's go swimming.|Sorry, I can't. I'm sick.|I'm a fish./It's a pool./Yes, it is.|못 하는 까닭도 함께 말해요.
      Let's play badminton.|Okay. Let's go.|It's badminton./I'm fine./Thank you.|함께 가자고 답해요.
      Let's eat pizza.|Good! I'm hungry.|It's Monday./I'm a pizza./Goodbye.|배고파서 좋다고 답해요.
      Let's play outside.|Sorry, I'm tired.|It's a ball./She's outside./I'm nine.|피곤해서 못 한다고 답해요.
      Do you want to play chess?|Sure!|It's chess./I'm Jun./You're welcome.|Sure!는 좋다는 말이에요.`),
    T('4영01-05', WHEN, `
      친구와 농구를 하고 싶을 때|Let's play basketball.|I can't play basketball./It's a basketball./Do you have a ball?
      친구와 책을 읽고 싶을 때|Let's read a book.|It's my book./Close your book./I have a book.
      친구와 노래하고 싶을 때|Let's sing together.|Don't sing./She can sing./Be quiet.
      좋다고 답할 때|Sounds great!|I'm sorry./I can't./No, thank you.
      바빠서 못 한다고 답할 때|Sorry, I'm busy.|Okay, let's go./Sounds good./I'm happy.
      피곤해서 못 한다고 답할 때|Sorry, I'm tired.|Sure!/Good idea!/I'm hungry.`, '“&” 하고 말해요.'),
    T('4영01-05', KO, `
      Let's play together.|우리 함께 놀자.|나는 혼자 놀아./나는 놀 수 없어./놀지 마.
      Let's take a picture.|사진을 찍자.|그림을 그리자./사진을 보자./사진을 주세요.
      Let's go to the park.|공원에 가자.|공원에 있어./공원이 커./집에 가자.
      Sounds good.|좋아.|소리가 커./미안해./싫어.
      Sorry, I can't.|미안하지만 안 돼.|미안하지만 싫어해./할 수 있어./괜찮아.
      I'm busy now.|나는 지금 바빠.|나는 지금 배고파./나는 버스에 있어./나는 지금 심심해.
      Let's not run.|뛰지 말자.|뛰자./뛸 수 없어./뛰고 있어.`, MEAN),
    T('4영02-05', BL, `
      _ go to the zoo.|Let's|Let/Is/I'm|함께 하자고 할 때 Let's를 써요.
      Let's _ baseball.|play|playing/plays/ride|Let's 다음에는 play를 그대로 써요.
      Let's _ a movie. (영화 보기)|watch|read/eat/ride|영화를 볼 때 watch를 써요.
      Sorry, I _. I'm sick.|can't|can/am/is|못 한다고 할 때 I can't를 써요.
      Sounds _! (좋아!)|good|sad/sick/busy|좋다고 답할 때 Sounds good!이에요.
      Let's make a _. ⛄|snowman|kite/robot/cake|눈사람은 snowman이에요.
      Let's fly a _. (연날리기)|kite|cake/bike/ball|연은 kite예요.`),
    hear('4영01-06', '무엇을 하자고 하나요?', `
      Let's play soccer.|축구하기|야구하기/수영하기/노래하기
      Let's go swimming.|수영하러 가기|낚시하러 가기/집에 가기/스키 타기
      It's snowing. Let's make a snowman.|눈사람 만들기|눈싸움하기/로봇 만들기/썰매 타기
      Let's read books in the library.|책 읽기|숙제하기/청소하기/그림 그리기
      I'm hungry. Let's eat pizza.|피자 먹기|피자 만들기/빵 사기/물 마시기
      Let's watch a movie.|영화 보기|사진 찍기/게임하기/시계 보기`),
    hear('4영01-06', '못 하는 까닭은?', `
      Let's play soccer. - Sorry, I can't. I'm sick.|아파서|바빠서/졸려서/배고파서
      Let's go swimming. - Sorry, I'm tired.|피곤해서|아파서/추워서/바빠서
      Let's play outside. - Sorry, I'm busy.|바빠서|아파서/더워서/무서워서
      Let's sing. - Sorry, I have a cold.|감기에 걸려서|피곤해서/배고파서/졸려서`),
  ] },
  { id: '4-e-8', name: '기분 말하기', t: [
    picWord('4영02-07', MOOD), wordKo('4영01-05', MOOD), koWord('4영01-05', MOOD), hearKo('4영01-05', MOOD),
    T('4영02-07', '알맞은 말은?\n@', `
      I have a new bike!|I'm happy.|I'm sad./I'm angry./I'm sick.|새 자전거가 생겨 기뻐요.
      I can't find my dog.|I'm sad.|I'm happy./I'm hungry./I'm excited.|개를 못 찾아 슬퍼요.
      I want some water.|I'm thirsty.|I'm sleepy./I'm angry./I'm happy.|물을 마시고 싶으면 목이 말라요.
      I want some food.|I'm hungry.|I'm scared./I'm sleepy./I'm sad.|먹을 것을 바라면 배가 고파요.
      I want to go to bed.|I'm sleepy.|I'm excited./I'm hungry./I'm thirsty.|자고 싶으면 졸려요.
      I see a big snake!|I'm scared.|I'm hungry./I'm sleepy./I'm thirsty.|큰 뱀을 보고 무서워해요.
      Let's go to the zoo! Wow!|I'm excited.|I'm sad./I'm sick./I'm angry.|동물원에 가서 신나요.`),
    T('4영02-08', RE, `
      Are you happy?|Yes, I am.|Yes, I do./Yes, I can./Yes, it is.|Are you로 물으면 I am으로 답해요.
      Are you angry?|No, I'm not.|No, I don't./No, I can't./No, it isn't.|Are you로 물으면 I'm not으로 답해요.
      How are you today?|I'm great!|I'm ten./I'm Sora./It's Monday.|오늘 기분을 물었어요.
      I'm sad.|Cheer up!|Good night!/Happy birthday!/You're welcome.|힘내라고 말해 줘요.
      I'm hungry.|Here's some bread.|Here's some water./Go to bed./Good morning.|배고픈 친구에게 빵을 줘요.
      I'm thirsty.|Here's some water.|Here's a pencil./Put on your coat./Goodbye.|목마른 친구에게 물을 줘요.
      I'm cold.|Close the window.|Open the window./Let's go swimming./Take off your coat.|추운 친구를 위해 창문을 닫아요.
      What's wrong?|I'm sick.|I'm a doctor./I'm nine./It's red.|무슨 일인지 물었어요.`),
    hear('4영01-06', '어떤 기분인가요?', `
      I'm so happy today.|기뻐요|슬퍼요/화나요/졸려요
      I can't find my cat. I'm sad.|슬퍼요|신나요/배고파요/기뻐요
      Are you tired? - Yes, I am.|피곤해요|화나요/무서워요/목말라요
      Are you hungry? - No, I'm thirsty.|목말라요|배고파요/피곤해요/아파요
      It's dark. I'm scared.|무서워요|기뻐요/졸려요/배고파요
      He's angry. Let's say sorry.|화났어요|기뻐요/졸려요/아파요`),
  ] },
];
