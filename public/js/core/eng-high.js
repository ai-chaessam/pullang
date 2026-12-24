// 영어 5~6학년. 문제와 글은 모두 새로 쓴 것이다. 적는 방법은 kit.js 의 rows, eng-kit.js 를 본다.
import { rows as T } from './kit.js';
import { table, picWord, wordKo, koWord, hearKo, hear } from './eng-kit.js';
const BL = '빈칸에 알맞은 말은?\n@', RE = '알맞은 대답은?\n“@”', KO = '무슨 뜻일까요?\n“@”', ASK = '빈칸에 알맞은 물음은?\n_ - @', MEAN = '“#” 이 말은 “&”라는 뜻이에요.';
const LIFE = table(`
  장소: hospital=병원=🏥, bank=은행=🏦, park=공원, museum=박물관, bakery=빵집, library=도서관, post office=우체국, restaurant=식당, bookstore=서점, police station=경찰서
  하는 일: get up=일어나다, go to bed=잠자리에 들다, brush my teeth=이를 닦다, wash my face=세수하다, have breakfast=아침을 먹다, do my homework=숙제하다, clean my room=방을 치우다, walk the dog=개를 산책시키다
  탈것: bus=버스=🚌, bike=자전거=🚲, subway=지하철, train=기차=🚆, plane=비행기=✈️, ship=배=🚢, taxi=택시, car=자동차=🚗`);
const PAST = table(`지난 일: went=갔다, ate=먹었다, saw=보았다, played=놀았다, visited=방문했다, made=만들었다, bought=샀다, read=읽었다, met=만났다, had=가졌다`);
const WIDE = table(`
  모습: tall=키가 큰, short=짧은, heavy=무거운, light=가벼운, fast=빠른, slow=느린, strong=힘이 센, weak=약한, old=오래된, new=새로운
  모습: easy=쉬운, difficult=어려운, clean=깨끗한, dirty=더러운, cheap=값이 싼, expensive=값이 비싼, empty=비어 있는, full=가득 찬, dark=어두운, bright=밝은
  자연: mountain=산, river=강, sea=바다, forest=숲, island=섬=🏝️, star=별=⭐, moon=달=🌙, sky=하늘, earth=지구=🌏, flower=꽃=🌸
  먹을거리: rice=밥=🍚, meat=고기=🍖, vegetable=채소, fruit=과일, soup=국, noodles=국수=🍜, sugar=설탕, salt=소금`);
const MONTHS = table(`달: January=1월, February=2월, March=3월, April=4월, May=5월, June=6월, July=7월, August=8월, September=9월, October=10월, November=11월, December=12월`);
const ORDER = table(`차례: first=첫 번째, second=두 번째, third=세 번째, fourth=네 번째, fifth=다섯 번째, sixth=여섯 번째, ninth=아홉 번째, tenth=열 번째`);
const BODY = table(`아픈 곳: headache=두통, stomachache=복통, toothache=치통, cold=감기, fever=열, runny nose=콧물, cough=기침, sore throat=목 아픔`);
const JOBS = table(`
  직업: doctor=의사=👩‍⚕️, cook=요리사=👨‍🍳, singer=가수=👩‍🎤, scientist=과학자=👩‍🔬, farmer=농부=👨‍🌾, painter=화가=👩‍🎨, pilot=조종사=👨‍✈️, teacher=교사=👩‍🏫
  직업: police officer=경찰관, firefighter=소방관, writer=작가, dancer=무용수, nurse=간호사, actor=배우, designer=디자이너, vet=수의사`);

export const ENG_HIGH = [
  { id: '5-e-1', name: '생활 낱말', t: [
    picWord('6영02-02', LIFE), wordKo('6영01-03', LIFE), koWord('6영01-03', LIFE), hearKo('6영01-03', LIFE),
    T('6영01-03', '어디일까요?\n@', `
      You can read many books there.|library|hospital/bakery/bank|책을 많이 읽는 곳은 도서관이에요.
      You can buy bread there.|bakery|bank/museum/park|빵을 사는 곳은 빵집이에요.
      Doctors and nurses work there.|hospital|library/bakery/museum|의사와 간호사가 일하는 곳은 병원이에요.
      You can send a letter there.|post office|bookstore/bakery/park|편지를 부치는 곳은 우체국이에요.
      You can see old things there.|museum|bank/bakery/hospital|옛날 물건을 보는 곳은 박물관이에요.
      You can eat lunch or dinner there.|restaurant|bookstore/bank/post office|점심이나 저녁을 먹는 곳은 식당이에요.
      You can buy new books there.|bookstore|bakery/museum/hospital|새 책을 사는 곳은 서점이에요.
      Police officers work there.|police station|post office/bakery/library|경찰관이 일하는 곳은 경찰서예요.`),
    T('6영01-03', BL, `
      I _ my teeth after lunch.|brush|wash/read/play|이를 닦을 때 brush를 써요.
      I _ my homework at home.|do|play/go/eat|숙제를 할 때 do를 써요.
      I _ to bed at ten.|go|do/have/get|잠자리에 들 때 go to bed라고 해요.
      I go to school by _.|bus|book/desk/park|버스를 타고 간다는 뜻이에요.
      I _ my room on Sundays.|clean|brush/eat/drink|방을 치울 때 clean을 써요.
      I _ breakfast at seven.|have|go/do/play|아침을 먹을 때 have를 써요.`),
  ] },
  { id: '5-e-2', name: '하루 일과', t: [
    T('6영02-07', RE, `
      What time do you get up?|I get up at seven.|It's seven o'clock./I go to bed at ten./Yes, I do.|몇 시에 일어나는지 물었어요.
      What time do you go to bed?|I go to bed at ten.|I get up at six./It's ten o'clock./I like my bed.|몇 시에 자는지 물었어요.
      What do you do after school?|I play soccer.|It's after school./I'm a student./At seven.|방과 후에 하는 일을 물었어요.
      How do you go to school?|I walk to school.|I go at eight./School is fun./I like school.|학교에 어떻게 가는지 물었어요.
      Do you have breakfast?|Yes, I always do.|Yes, I am./It's lunchtime./At night.|아침을 먹는지 물었어요.
      When do you do your homework?|After dinner.|At my school./With a pencil./It's difficult.|언제 숙제하는지 물었어요.
      What does she do on Sundays?|She plays tennis.|I play tennis./She is Sunday./It's Sunday.|그녀가 일요일에 하는 일을 물었어요.`),
    T('6영02-07', ASK, `
      I get up at six thirty.|When do you get up?|How old are you?/Where do you live?/What's this?
      I go to school by bus.|How do you get to school?|When is school?/Who is he?/What time is it?
      I read books after dinner.|What do you do at night?|What time is it now?/Is this your book?/How are you?
      I have lunch at twelve.|When do you have lunch?|What's for lunch?/Are you hungry?/Is it lunch?`, '“&” 하고 물어요.'),
    T('6영01-03', BL, `
      I get up _ seven.|at|on/in/to|시각 앞에는 at을 써요.
      I play tennis _ Sundays.|on|at/in/to|요일 앞에는 on을 써요.
      I brush my teeth _ the morning.|in|on/at/to|아침에라고 할 때 in the morning이라고 해요.
      She _ up at six.|gets|get/getting/to get|she 다음에는 gets를 써요.
      He _ to school at eight.|goes|go/going/to go|he 다음에는 goes를 써요.
      My sister _ breakfast at seven.|has|have/having/to have|my sister 다음에는 has를 써요.
      What time _ he go to bed?|does|do/is/are|he에게는 does를 써요.
      I _ eat candy. Never!|don't|doesn't/am not/isn't|I 다음에는 don't를 써요.`),
    T('6영01-04', '@', `
      I get up at 6. I have breakfast at 7. I go to school at 8.~아침을 먹는 시각은?|7시|6시/8시/9시|have breakfast at 7이라서 7시예요.
      Jun reads books at 8 and goes to bed at 10.~준이 자는 시각은?|10시|8시/9시/6시|goes to bed at 10이라서 10시예요.
      Mina walks to school. Tom goes to school by bus.~톰은 어떻게 학교에 갈까요?|버스를 타고|걸어서/지하철로/자전거로|by bus는 버스를 타고 간다는 뜻이에요.
      I play the piano on Mondays and swim on Fridays.~금요일에 하는 일은?|수영|피아노/축구/독서|swim on Fridays는 금요일마다 수영한다는 뜻이에요.
      I do my homework before dinner. After dinner, I watch TV.~저녁을 먹은 뒤 하는 일은?|텔레비전 보기|숙제하기/책 읽기/설거지하기|After dinner, 저녁 먹은 뒤에 TV를 봐요.
      Sora gets up at 7 on weekdays and at 9 on Sundays.~일요일에 일어나는 시각은?|9시|7시/8시/10시|at 9 on Sundays라서 일요일에는 9시예요.`),
    hear('6영01-04', '몇 시에 하나요?', `
      I get up at seven.|7시|6시/8시/11시
      What time do you go to bed? - At nine thirty.|9시 30분|9시 13분/10시 30분/9시
      She has lunch at twelve thirty.|12시 30분|12시/2시 30분/12시 13분
      He goes to school at eight ten.|8시 10분|8시/10시 8분/8시 30분
      I have dinner at six.|6시|5시/7시/6시 30분`),
    hear('6영01-04', '무엇을 하나요?', `
      What do you do after school? - I play basketball.|농구하기|야구하기/독서하기/숙제하기
      I walk my dog in the morning.|개 산책시키기|개 씻기기/걸어서 학교 가기/방 치우기
      She plays the piano after dinner.|피아노 치기|저녁 만들기/노래하기/숙제하기
      On Sundays, I clean my room.|방 치우기|손 씻기/책 읽기/늦잠 자기
      I brush my teeth before bed.|이 닦기|머리 빗기/세수하기/책 읽기`),
  ] },
  { id: '5-e-3', name: '길 찾기', t: [
    T('6영01-03', KO, `
      Where is the bank?|은행이 어디에 있나요?|은행이 언제 여나요?/은행에 갈까요?/이것은 은행인가요?
      Go straight.|곧장 가세요.|왼쪽으로 도세요./멈추세요./돌아오세요.
      Turn left.|왼쪽으로 도세요.|오른쪽으로 도세요./곧장 가세요./왼손을 드세요.
      Turn right at the corner.|모퉁이에서 오른쪽으로|모퉁이에서 왼쪽으로/모퉁이까지 곧장/모퉁이에서 멈춰요
      It's on your left.|왼쪽에 있어요.|오른쪽에 있어요./앞에 있어요./뒤에 있어요.
      It's next to the park.|공원 옆에 있어요.|공원 안에 있어요./공원 뒤에 있어요./공원에서 멀어요.
      It's behind the school.|학교 뒤에 있어요.|학교 앞에 있어요./학교 옆에 있어요./학교 안에 있어요.
      Go straight two blocks.|두 구역 곧장 가세요.|두 번 도세요./두 시까지 오세요./두 명이 가세요.`, MEAN),
    T('6영02-05', BL, `
      _ is the museum? It's next to the bank.|Where|When/Who/What|어디인지 물을 때 Where를 써요.
      Turn _ and go straight. (오른쪽)|right|left/up/back|오른쪽은 right예요.
      Turn _ at the bank. (왼쪽)|left|right/down/front|왼쪽은 left예요.
      It's _ to the bakery. (옆)|next|front/behind/near|옆에 있을 때 next to를 써요.
      It's in _ of the park. (앞)|front|next/behind/right|앞에 있을 때 in front of를 써요.
      It's _ the bank and the park. (사이)|between|behind/next/under|둘 사이에 있을 때 between을 써요.
      Go _ one block. (곧장)|straight|left/next/between|곧장은 straight예요.
      You _ miss it. (꼭 찾을 거예요)|can't|can/are/do|놓칠 수 없다, 쉽게 찾는다는 말이에요.`),
    T('6영02-07', RE, `
      Excuse me. Where is the library?|It's next to the school.|It's a big book./I go by bus./Yes, it is.|도서관이 어디인지 물었어요.
      How can I get to the park?|Go straight and turn left.|I play in the park./It's a park./At three o'clock.|공원에 가는 길을 물었어요.
      Is there a bank near here?|Yes, it's on your right.|Yes, I do./I like the bank./It's money.|가까이에 은행이 있는지 물었어요.
      Thank you for your help.|You're welcome.|I'm sorry./Excuse me./Turn left.|고맙다는 말에 답해요.
      Is it far from here?|No, it takes five minutes.|No, I don't./It's a car./Yes, I can.|여기서 먼지 물었어요.`),
    T('6영01-04', '@', `
      Go straight and turn left. It's next to the bank.~찾는 곳은 어디 옆에 있나요?|은행|공원/학교/병원|next to the bank는 은행 옆이라는 뜻이에요.
      The bakery is between the bank and the bookstore.~은행과 서점 사이에 있는 곳은?|빵집|우체국/공원/식당|between은 둘 사이라는 뜻이에요. bakery는 빵집이에요.
      The park is behind the school. The bank is in front of it.~학교 뒤에 있는 곳은?|공원|은행/병원/도서관|behind the school은 학교 뒤라는 뜻이에요.
      Turn right at the bakery. The museum is on your left.~오른쪽으로 도는 곳은?|빵집|박물관/은행/학교|Turn right at the bakery라서 빵집이에요.
      The hospital is far. Take the bus.~병원에 갈 때 타는 것은?|버스|기차/자전거/택시|Take the bus는 버스를 타라는 뜻이에요.
      Go straight two blocks. You can see the library.~몇 구역을 가나요?|두 구역|한 구역/세 구역/네 구역|two blocks는 두 구역이라는 뜻이에요.`),
    hear('6영01-04', '어떻게 가나요?', `
      Turn left at the bank.|은행에서 왼쪽으로|은행에서 오른쪽으로/은행까지 곧장/은행 뒤로
      Go straight and turn right.|곧장 가서 오른쪽으로|곧장 가서 왼쪽으로/오른쪽으로 두 번/왼쪽으로 가서 곧장
      Go straight one block.|한 구역 곧장|두 구역 곧장/한 번 왼쪽으로/세 구역 곧장
      Turn right at the corner.|모퉁이에서 오른쪽으로|모퉁이에서 왼쪽으로/모퉁이에서 곧장/공원에서 오른쪽으로`),
    hear('6영01-04', '어디에 있나요?', `
      Where is the bank? - It's next to the park.|공원 옆|공원 앞/은행 옆/공원 뒤
      The museum is behind the library.|도서관 뒤|도서관 앞/박물관 뒤/도서관 옆
      It's in front of the school.|학교 앞|학교 뒤/학교 옆/학교 안
      It's between the bank and the bakery.|은행과 빵집 사이|은행과 공원 사이/빵집 뒤/은행 앞
      The hospital is on your left.|왼쪽|오른쪽/앞/뒤`),
  ] },
  { id: '5-e-4', name: '물건 사기', t: [
    T('6영02-07', RE, `
      May I help you?|I'm looking for a cap.|You're welcome./I'm a cap./Yes, you are.|손님은 찾는 물건을 말해요.
      How much is it?|It's five thousand won.|It's five o'clock./I'm five./There are five.|값을 물었어요.
      How much are these shoes?|They're ten thousand won.|It's ten o'clock./They're new./It's big.|신발의 값을 물었어요.
      What color do you want?|A blue one, please.|It's too big./Two, please./It's cheap.|원하는 색을 물었어요.
      It's two thousand won.|Okay, I'll take it.|It's two o'clock./I'm sorry./You're welcome.|사겠다고 할 때 I'll take it.이라고 해요.
      Here's your change.|Thank you.|How much is it?/May I help you?/It's red.|거스름돈을 받고 고맙다고 해요.
      How about this red one?|It's nice. I'll take it.|I'm fine./It's Monday./I'm red.|물건을 권하는 말이에요.`),
    T('6영01-03', '얼마인가요?\n@', `
      It's one thousand won.|1,000원|100원/10,000원/1,100원
      It's five hundred won.|500원|5,000원/50원/1,500원
      It's three thousand won.|3,000원|300원/30,000원/13,000원
      It's ten thousand won.|10,000원|1,000원/100,000원/2,000원
      It's two thousand five hundred won.|2,500원|2,050원/5,200원/25,000원
      It's seven thousand won.|7,000원|700원/11,000원/70,000원
      It's four thousand eight hundred won.|4,800원|4,080원/8,400원/48,000원`, 'hundred는 백, thousand는 천이라서 %.'),
    T('6영02-07', BL, `
      How _ is this bag?|much|many/old/tall|값을 물을 때 How much를 써요.
      How much _ these shoes?|are|is/am/do|shoes는 여러 개라서 are를 써요.
      I'm looking _ a hat.|for|at/on/to|찾고 있을 때 looking for를 써요.
      It's too big. Do you have a _ one?|small|big/tall/long|커서 작은 것을 찾아요.
      It's too expensive. Is there a _ one?|cheap|big/new/heavy|비싸서 싼 것을 찾아요.
      I'll _ it. (살게요)|take|give/sell/make|사겠다고 할 때 I'll take it.이에요.`),
    T('6영01-04', '@', `
      An apple is 1,000 won. A banana is 500 won. I buy two apples.~모두 얼마인가요?|2,000원|1,500원/1,000원/2,500원|1,000원짜리 사과 2개라서 2,000원이에요.
      The red cap is 8,000 won. The blue cap is 6,000 won.~더 싼 모자는?|파란 모자|빨간 모자/노란 모자/값이 같아요|6,000원이 8,000원보다 싸요.
      Mina has 5,000 won. The book is 4,000 won.~책을 사면 남는 돈은?|1,000원|9,000원/2,000원/4,000원|5,000원에서 4,000원을 빼면 1,000원이에요.
      This bag is too small. I want a big one.~찾는 가방은?|큰 가방|작은 가방/빨간 가방/싼 가방|I want a big one은 큰 것을 바란다는 뜻이에요.
      Jun wants a green shirt. The store has blue shirts and white shirts.~준이 찾는 색은?|초록색|파란색/흰색/검은색|wants a green shirt, 초록 셔츠를 찾아요.
      I buy one pencil and two erasers. An eraser is 500 won.~지우개 값은 모두 얼마?|1,000원|500원/1,500원/2,000원|500원짜리 지우개 2개라서 1,000원이에요.`),
    hear('6영01-04', '얼마인가요?', `
      How much is it? - It's two thousand won.|2,000원|3,000원/200원/12,000원
      It's five thousand won.|5,000원|500원/15,000원/9,000원
      It's nine hundred won.|900원|9,000원/500원/1,900원
      It's six thousand won.|6,000원|7,000원/600원/16,000원
      It's three thousand five hundred won.|3,500원|5,300원/3,000원/3,050원
      It's twenty thousand won.|20,000원|12,000원/2,000원/10,000원`),
    hear('6영01-04', '무엇을 찾고 있나요?', `
      May I help you? - Yes, I'm looking for a cap.|모자|컵/가방/신발
      I'm looking for a blue shirt.|파란 셔츠|검은 셔츠/파란 치마/파란 신발
      Do you have a big bag?|큰 가방|작은 가방/큰 모자/긴 바지
      How much are these gloves?|장갑|안경/양말/신발`),
  ] },
  { id: '5-e-5', name: '부탁하고 허락받기', t: [
    T('6영02-07', RE, `
      Can you help me?|Sure. What is it?|I'm fine./You're welcome./It's mine.|부탁을 들어줄 때 Sure.라고 해요.
      May I sit here?|Yes, of course.|I'm sitting./It's a chair./Yes, I am.|앉아도 되는지 물었어요.
      Can I use your eraser?|Sure. Here you are.|It's an eraser./I can use it./No, it isn't.|빌려줄 때 Here you are.라고 해요.
      Can I drink some water?|Go ahead.|I'm thirsty./It's cold./I drink water.|그러라고 할 때 Go ahead.라고 해요.
      Can you open the window?|No problem.|It's a window./I'm closed./Thank you.|기꺼이 해 줄 때 No problem.이라고 해요.
      May I take a picture here?|No, you can't.|No, I'm not./No, it isn't./It's a picture.|안 된다고 답하는 말이에요.
      Can I go outside?|Sorry, it's raining.|I'm outside./It's a door./Yes, it is.|안 되는 까닭을 말해요.`),
    T('6영01-03', '무엇을 부탁하나요?\n“@”', `
      Can you close the door?|문 닫기|문 열기/문 고치기/문 앞에 서기
      Can you carry this box?|상자 옮기기|상자 열기/상자 만들기/상자 버리기
      Can you turn off the light?|불 끄기|불 켜기/텔레비전 끄기/창문 닫기
      Can I borrow your umbrella?|우산 빌리기|우산 사기/우산 접기/우산 찾기
      Can you speak slowly?|천천히 말하기|크게 말하기/빨리 걷기/조용히 하기
      Can you wait for me?|기다려 주기|먼저 가기/도와주기/불러 주기
      Can I go to the bathroom?|화장실 가기|목욕하기/집에 가기/손 들기`, '“#” 하고 부탁했어요.'),
    T('6영02-07', BL, `
      _ I come in? - Yes, please.|May|Am/Do/Is|들어가도 되는지 물을 때 May I를 써요.
      Can you _ me? This box is heavy.|help|sing/eat/like|상자가 무거워 도와 달라고 해요.
      Can I _ your pen? - Sure.|use|be/am/uses|Can I 다음에는 use를 그대로 써요.
      Here you _.|are|is/am/do|물건을 건넬 때 Here you are.라고 해요.
      You _ run here. It's a library.|can't|can/are/do|도서관에서는 뛰면 안 돼요.
      _ you for your help.|Thank|Sorry/Please/Sure|도와줘서 고맙다는 말이에요.
      Excuse _. Can I ask you something?|me|my/I/you|말을 걸 때 Excuse me.라고 해요.`),
    T('6영02-06', '이럴 때 하는 말은?\n@', `
      교실에 들어가도 되는지 물을 때|May I come in?|Can you come?/Where is it?/Let's go home.
      친구의 자를 빌리고 싶을 때|Can I use your ruler?|Is this a ruler?/Here you are./It's my ruler.
      짐이 무거워 도움이 필요할 때|Can you help me?|May I help you?/Go ahead./No problem.
      부탁을 기꺼이 들어줄 때|No problem.|I'm sorry./No, you can't./Excuse me.
      부탁을 들어줄 수 없을 때|Sorry, I can't.|Sure./Of course./Go ahead.
      사진을 찍어도 되는지 물을 때|May I take a picture?|Is it a picture?/Can you draw it?/Look at the picture.`, '“&” 하고 말해요.'),
    hear('6영01-04', '무엇을 부탁하나요?', `
      Can you open the window?|창문 열기|창문 닫기/문 열기/창문 닦기
      Can I use your phone?|전화기 쓰기|전화번호 묻기/사진 보기/컴퓨터 쓰기
      Can you help me with my homework?|숙제 돕기|청소 돕기/숙제 보여 주기/요리 돕기
      Can I have some water?|물 마시기|우유 마시기/손 씻기/물 버리기
      Can you turn on the TV?|텔레비전 켜기|텔레비전 끄기/불 켜기/소리 줄이기`),
    hear('6영01-04', '부탁을 들어주었나요?', `
      Can I use your pen? - Sure. Here you are.|네, 빌려줬어요|아니요, 바빠요/아니요, 없어요/아니요, 고장 났어요
      Can you help me? - Sorry, I'm busy now.|아니요, 바빠요|네, 도와줘요/아니요, 아파요/네, 기다려요
      May I sit here? - Of course.|네, 앉아도 돼요|아니요, 안 돼요/아니요, 자리 있어요/네, 서 있어요
      Can I eat this cake? - No, you can't. It's for Dad.|아니요, 아빠 거예요|네, 먹어도 돼요/아니요, 엄마 거예요/네, 맛있어요`),
  ] },
  { id: '5-e-6', name: '지난 일 말하기', t: [
    wordKo('6영01-03', PAST), koWord('6영01-03', PAST),
    T('6영02-06', '지난 일로 바꾸면?\n@', `
      go|went|goed/going/goes|go의 지난 일은 went예요.
      eat|ate|eated/eating/eats|eat의 지난 일은 ate예요.
      see|saw|seed/seeing/sees|see의 지난 일은 saw예요.
      play|played|plaied/playing/plays|play의 지난 일은 played예요.
      make|made|maked/making/makes|make의 지난 일은 made예요.
      have|had|haved/having/has|have의 지난 일은 had예요.
      visit|visited|visit/visiting/visits|visit의 지난 일은 visited예요.
      watch|watched|watch/watching/watches|watch의 지난 일은 watched예요.`),
    T('6영02-07', RE, `
      What did you do yesterday?|I played badminton.|I play badminton now./I'm playing./Yes, I did.|어제 한 일은 지난 일로 말해요.
      How was your weekend?|It was great.|It's Sunday./I'm great./It is Monday.|주말이 어땠는지 물었어요.
      Where did you go?|I went to the museum.|I go to school./I'm at home./Yes, I went.|어디에 갔는지 물었어요.
      Did you have a good time?|Yes, I did.|Yes, I am./Yes, I do./Yes, it is.|Did you로 물으면 I did로 답해요.
      What did you eat?|I ate noodles.|I eat at noon./I'm hungry./It was fun.|무엇을 먹었는지 물었어요.
      Did you see a tiger?|No, I didn't.|No, I don't./No, I'm not./No, it isn't.|Did you로 물으면 I didn't로 답해요.`),
    T('6영02-06', BL, `
      I _ to the beach last summer.|went|go/going/goes|last summer는 지난여름이라 went를 써요.
      We _ soccer yesterday.|played|play/playing/plays|yesterday는 어제라서 played를 써요.
      It _ sunny yesterday.|was|is/are/am|어제 날씨라서 was를 써요.
      What _ you do yesterday?|did|do/does/are|어제 일을 물을 때 did를 써요.
      I _ my grandmother last week.|visited|visit/visiting/visits|지난주 일이라 visited를 써요.
      I _ a movie last night.|watched|watch/watching/watches|어젯밤 일이라 watched를 써요.
      They _ happy yesterday.|were|was/are/is|they의 지난 일은 were를 써요.`),
    T('6영01-04', '@', `
      I went to the zoo with my dad. We saw a big lion.~누구와 갔나요?|아빠|엄마/친구/동생|with my dad는 아빠와 함께라는 뜻이에요.
      Last Sunday, I went to the park. I flew a kite.~공원에서 한 일은?|연날리기|자전거 타기/축구하기/그림 그리기|flew a kite는 연을 날렸다는 뜻이에요.
      Jun visited his uncle in Busan. They swam in the sea.~준이 간 곳은?|부산|서울/제주도/대전|uncle in Busan, 부산에 사는 삼촌 댁에 갔어요.
      It was rainy yesterday. I stayed home and read books.~집에 있었던 까닭은?|비가 와서|아파서/바빠서/추워서|It was rainy, 비가 와서 집에 있었어요.
      I made a cake for Mom. It was her birthday.~케이크를 만든 까닭은?|엄마 생일이라서|내 생일이라서/배가 고파서/숙제라서|her birthday는 엄마의 생일을 말해요.
      I had a cold, so I went to the hospital.~병원에 간 까닭은?|감기에 걸려서|이가 아파서/다리를 다쳐서/친구를 보러|had a cold는 감기에 걸렸다는 뜻이에요.`),
    hear('6영01-04', '무엇을 했나요?', `
      What did you do yesterday? - I played baseball.|야구|축구/농구/수영
      I went to the museum last Saturday.|박물관 가기|동물원 가기/집에서 쉬기/영화 보기
      We made pizza last night.|피자 만들기|빵 사기/피자 시키기/그림 그리기
      I watched a movie with my sister.|영화 보기|책 읽기/쇼핑하기/사진 찍기
      I cleaned my room this morning.|방 치우기|설거지하기/이 닦기/숙제하기
      She visited her grandparents.|조부모님 찾아뵙기|친구 만나기/선생님 만나기/삼촌 만나기`),
    hear('6영01-04', '어땠나요?', `
      How was your trip? - It was great.|아주 좋았어요|지루했어요/힘들었어요/추웠어요
      How was the movie? - It was sad.|슬펐어요|재미있었어요/무서웠어요/길었어요
      The food was delicious.|맛있었어요|매웠어요/비쌌어요/뜨거웠어요
      It was cold and windy.|춥고 바람 불었어요|덥고 맑았어요/비가 왔어요/따뜻했어요`),
  ] },
  { id: '5-e-7', name: '문장 바르게 쓰기', t: [
    T('6영02-03', '바르게 쓴 문장은?\n@', `
      나는 한국에 살아요.|I live in Korea.|i live in Korea./I live in korea./I Live in Korea.|문장 첫 글자, I, 나라 이름은 대문자로 써요.
      내 이름은 민호예요.|My name is Minho.|my name is Minho./My name is minho./My Name is Minho.|문장 첫 글자와 사람 이름은 대문자로 써요.
      오늘은 월요일이에요.|It is Monday.|it is Monday./It is monday./It Is Monday.|요일 이름은 대문자로 시작해요.
      그녀는 영어를 좋아해요.|She likes English.|She likes english./she likes English./She Likes English.|English는 늘 대문자로 시작해요.
      나는 8월을 좋아해요.|I like August.|I like august./i like August./I Like august.|달 이름은 대문자로 시작해요.
      톰은 내 친구예요.|Tom is my friend.|tom is my friend./Tom is my Friend./tom is My friend.|사람 이름은 대문자로 시작해요.
      우리는 서울에 가요.|We go to Seoul.|we go to Seoul./We go to seoul./We Go to Seoul.|도시 이름은 대문자로 시작해요.
      나는 행복해요.|I am happy.|i am happy./I Am happy./I am Happy.|I는 늘 대문자로 써요.`),
    T('6영02-03', '문장 끝에 알맞은 문장 부호는?\n@', `
      What is your name|물음표 ?|마침표 ./쉼표 ,/큰따옴표 “ ”|묻는 문장 끝에는 물음표를 써요.
      I like apples|마침표 .|물음표 ?/쉼표 ,/큰따옴표 “ ”|설명하는 문장 끝에는 마침표를 써요.
      Do you like soccer|물음표 ?|마침표 ./쉼표 ,/큰따옴표 “ ”|묻는 문장 끝에는 물음표를 써요.
      She is my sister|마침표 .|물음표 ?/쉼표 ,/큰따옴표 “ ”|설명하는 문장 끝에는 마침표를 써요.
      Where is my bag|물음표 ?|마침표 ./쉼표 ,/큰따옴표 “ ”|묻는 문장 끝에는 물음표를 써요.
      We went to the park|마침표 .|물음표 ?/쉼표 ,/큰따옴표 “ ”|설명하는 문장 끝에는 마침표를 써요.
      How much is it|물음표 ?|마침표 ./쉼표 ,/큰따옴표 “ ”|묻는 문장 끝에는 물음표를 써요.`),
    T('6영02-06', '낱말을 바르게 늘어놓은 것은?\n@', `
      나는 사과를 좋아해요.|I like apples.|I apples like./Apples like I./Like I apples.|영어는 누가, 무엇을 하다, 무엇을 차례로 써요.
      그는 키가 커요.|He is tall.|He tall is./Tall is he./Is tall he.|he is 다음에 모습을 써요.
      너는 수영할 수 있니?|Can you swim?|You swim can?/Swim can you?/Can swim you?|물을 때는 Can을 맨 앞에 써요.
      이것은 뭐예요?|What is this?|What this is?/This what is?/Is this what?|What is 다음에 this를 써요.
      나는 책을 읽어요.|I read a book.|I a book read./A book I read./Read I a book.|read 다음에 a book을 써요.
      그녀는 빨간 가방이 있어요.|She has a red bag.|She has a bag red./She a red bag has./Has she red a bag.|색을 나타내는 말은 물건 앞에 써요.
      너는 어디에 사니?|Where do you live?|Where you do live?/Do where you live?/You live do where?|물을 때는 Where do you 차례로 써요.
      나는 7시에 일어나요.|I get up at seven.|I at seven up get./Get up seven at I./I up get seven at.|시각은 문장 끝에 at과 함께 써요.`),
    T('6영02-03', '줄여서 쓰면?\n@', `
      I am|I'm|Im/i'm/Im'|a를 빼고 그 자리에 작은따옴표를 써서 I'm이에요.
      do not|don't|dont/do'nt/dont'|o를 빼고 그 자리에 작은따옴표를 써요.
      cannot|can't|cant/ca'nt/cant'|no를 빼고 그 자리에 작은따옴표를 써요.
      it is|it's|its'/i'ts/it,s|i를 빼고 그 자리에 작은따옴표를 써요.
      she is|she's|shes/sh'es/shes'|i를 빼고 그 자리에 작은따옴표를 써요.`),
    T('6영02-08', '카드의 빈칸에 알맞은 말은?\n@', `
      _ Mom, Thank you. Love, Jun|Dear|Love/From/Bye|편지는 Dear로 시작해요.
      Dear Sora, _ birthday!|Happy|Sorry/Good night/Nice to|생일 축하는 Happy birthday!예요.
      Dear Dad, _ you for the bike.|Thank|Sorry/Please/Happy|고맙다는 말은 Thank you예요.
      Dear Amy, I'm _ I was late.|sorry|happy/thank/good|늦어서 미안하다는 말이에요.
      Come to my party! _: 3 p.m.|Time|Place/Name/Color|3 p.m.은 시각이라 Time이에요.
      Come to my party! _: my house|Place|Time/Day/Age|my house는 장소라 Place예요.`),
    hear('6영01-01', '들은 문장은?', `
      I like English.|I like English.|I like oranges./I speak English./We like English.
      Is she your sister?|Is she your sister?|She is your sister./Is he your sister?/Is she a sister?
      Can you swim?|Can you swim?|You can swim./Can he swim?/Can you sing?
      He is my friend.|He is my friend.|Is he my friend?/She is my friend./He is my father.
      Do you have a pen?|Do you have a pen?|I have a pen./Do you have a pan?/Do you like a pen?`),
  ] },
  { id: '5-e-8', name: '짧은 글 읽기', t: [
    T('6영01-04', '@', `
      My name is Amy. I'm from Canada. I like Korean food.~에이미는 어느 나라에서 왔나요?|캐나다|한국/미국/호주|I'm from Canada는 캐나다에서 왔다는 뜻이에요.
      My name is Amy. I'm from Canada. I like Korean food.~에이미가 좋아하는 것은?|한국 음식|캐나다 음식/한국 노래/캐나다 날씨|I like Korean food는 한국 음식을 좋아한다는 뜻이에요.
      I have a dog. His name is Coco. He is small and white.~코코는 어떤 개인가요?|작고 흰 개|크고 흰 개/작고 검은 개/크고 갈색인 개|small and white는 작고 희다는 뜻이에요.
      My favorite season is winter. I can ski and make a snowman.~좋아하는 계절은?|겨울|봄/여름/가을|winter는 겨울이에요. 스키와 눈사람도 나와요.
      My brother is a cook. He makes great pasta.~남자 형제의 직업은?|요리사|가수/의사/농부|cook은 요리사예요.
      There are four people in my family: Dad, Mom, my sister and me.~가족은 몇 명인가요?|네 명|세 명/다섯 명/여섯 명|four people은 네 사람이라는 뜻이에요.
      My room is small, but I like it. There is a big window.~방에 있는 것은?|큰 창문|큰 침대/작은 창문/큰 책상|a big window는 큰 창문이에요.
      I have math on Monday and art on Friday. I like art.~좋아하는 과목은?|미술|수학/음악/과학|I like art는 미술을 좋아한다는 뜻이에요.
      It's Jun's birthday. Sora gives him a book. I give him a cap.~소라의 선물은?|책|모자/케이크/연필|gives him a book, 준에게 책을 줘요.
      The party is on Saturday at 2. It's at my house.~파티 시각은?|토요일 2시|일요일 2시/토요일 12시/금요일 2시|on Saturday at 2는 토요일 2시예요.
      My grandfather lives in the country. He has ten cows.~할아버지 소는 몇 마리?|10마리|2마리/12마리/20마리|ten cows는 소 10마리예요.
      This animal is very tall. It has a long neck. It eats leaves.~이 동물은?|기린|코끼리/사자/토끼|키가 크고 목이 긴 동물은 기린이에요.
      This animal is big and gray. It has a long nose.~이 동물은?|코끼리|기린/호랑이/곰|크고 회색이며 코가 긴 동물은 코끼리예요.
      It is a fruit. It is long and yellow. Monkeys like it.~이 과일은?|바나나|사과/포도/수박|길고 노란 과일은 바나나예요.`),
    T('6영01-04', '글과 맞으면 O, 틀리면 X예요.\n@', `
      Tom gets up at 6 and runs in the park.~톰은 아침에 달려요.|O||6시에 일어나 공원에서 달려요.
      I have two cats. They are black.~고양이는 흰색이에요.|X||black은 검은색이에요.
      Sora can swim, but she can't ski.~소라는 스키를 못 타요.|O||can't ski는 스키를 못 탄다는 뜻이에요.
      We went to Jejudo by plane.~배를 타고 갔어요.|X||by plane은 비행기를 타고 갔다는 뜻이에요.
      The library opens at 9 and closes at 6.~도서관은 6시에 문을 닫아요.|O||closes at 6은 6시에 닫는다는 뜻이에요.
      Don't eat or run in the museum.~박물관에서 뛰어도 돼요.|X||Don't run은 뛰지 말라는 뜻이에요.
      Mina is ten. Her brother is seven.~미나가 남자 형제보다 어려요.|X||미나는 열 살, 남자 형제는 일곱 살이에요.
      It was hot, so we drank cold water.~날씨가 추웠어요.|X||hot은 덥다는 뜻이에요.`),
    T('6영01-07', '안내문을 읽어요.\n@', `
      SALE! All shoes 50% off~무엇을 싸게 파나요?|신발|모자/가방/책|shoes는 신발, 50% off는 반값이라는 뜻이에요.
      No Food or Drinks~하면 안 되는 일은?|먹고 마시기|사진 찍기/뛰기/떠들기|No Food or Drinks는 먹거나 마시지 말라는 뜻이에요.
      Library: Be Quiet~지켜야 할 일은?|조용히 하기|손 씻기/줄 서기/신발 벗기|Be Quiet는 조용히 하라는 뜻이에요.
      Wet Floor! Be Careful~조심해야 하는 까닭은?|바닥이 젖어서|바닥이 뜨거워서/문이 닫혀서/길이 좁아서|Wet Floor는 젖은 바닥이라는 뜻이에요.
      Zoo: Open 9 a.m. - 5 p.m.~동물원은 언제 여나요?|오전 9시|오후 5시/오전 5시/오후 9시|a.m.은 오전, p.m.은 오후예요.
      Lost Dog! Small, brown. Call Jun.~준은 무엇을 찾나요?|작은 갈색 개|큰 갈색 개/작은 흰 개/갈색 고양이|small은 작은, brown은 갈색이에요.`),
    hear('6영01-04', '누구를 소개하나요?', `
      This is my uncle. He is a pilot.|조종사인 삼촌|의사인 삼촌/조종사인 형/요리사인 아빠
      Look at my cat. She is white and small.|작고 흰 고양이|크고 흰 고양이/작고 흰 개/검은 고양이
      This is my friend, Amy. She is good at math.|수학을 잘하는 친구|미술을 잘하는 친구/수학 선생님/노래를 잘하는 친구
      My grandmother lives in Busan. She likes flowers.|꽃을 좋아하는 할머니|부산에 사는 이모/개를 기르는 할머니/꽃을 파는 친구`),
    hear('6영01-04', '물음에 답하세요. 언제인가요?', `
      The party is on Friday at four.|금요일 4시|토요일 4시/금요일 5시/목요일 4시
      Let's meet at three o'clock on Sunday.|일요일 3시|토요일 3시/일요일 2시/월요일 3시
      The movie starts at five thirty.|5시 30분|5시/5시 13분/9시 30분
      The library is closed on Mondays. Come on Tuesday.|화요일|월요일/목요일/일요일`),
  ] },
  { id: '6-e-1', name: '낱말 넓히기', t: [
    wordKo('6영01-03', WIDE), koWord('6영01-03', WIDE), picWord('6영02-02', WIDE), hearKo('6영01-03', WIDE),
    T('6영01-03', '뜻이 반대인 낱말은?\n@', `
      big|small|tall/old/heavy|big은 큰, small은 작은이에요.
      fast|slow|strong/light/new|fast는 빠른, slow는 느린이에요.
      heavy|light|big/slow/dark|heavy는 무거운, light는 가벼운이에요.
      easy|difficult|cheap/clean/short|easy는 쉬운, difficult는 어려운이에요.
      clean|dirty|empty/bright/easy|clean은 깨끗한, dirty는 더러운이에요.
      full|empty|cheap/heavy/clean|full은 가득 찬, empty는 비어 있는이에요.
      strong|weak|tall/fast/old|strong은 힘이 센, weak는 약한이에요.
      cheap|expensive|easy/dirty/small|cheap은 값이 싼, expensive는 값이 비싼이에요.
      long|short|light/big/new|long은 긴, short는 짧은이에요.
      hot|cold|dry/dark/slow|hot은 더운, cold는 추운이에요.`),
    T('6영01-03', '나머지를 모두 담는 낱말은?\n@', `
      apple, banana, grape|fruit|animal/color/sport|모두 과일이라서 fruit예요.
      soccer, tennis, baseball|sport|food/fruit/job|모두 운동이라서 sport예요.
      red, blue, green|color|season/animal/fruit|모두 색이라서 color예요.
      spring, summer, winter|season|color/subject/month|모두 계절이라서 season이에요.
      math, art, music|subject|season/job/sport|모두 과목이라서 subject예요.
      dog, lion, rabbit|animal|fruit/family/food|모두 동물이라서 animal이에요.
      carrot, potato, onion|vegetable|fruit/drink/meat|모두 채소라서 vegetable이에요.
      brother, aunt, father|family|friend/class/job|모두 가족이라서 family예요.`),
  ] },
  { id: '6-e-2', name: '날짜와 행사', t: [
    wordKo('6영01-03', MONTHS), koWord('6영01-03', MONTHS), wordKo('6영01-03', ORDER),
    T('6영02-07', RE, `
      When is your birthday?|It's on May 5th.|I'm twelve years old./It's five o'clock./It's Monday.|생일이 며칠인지 물었어요.
      What's the date today?|It's June 1st.|It's sunny./It's two thirty./It's my turn.|날짜를 물었어요.
      Can you come to my party?|Sure, I can.|Yes, I am./It's a party./You're welcome.|파티에 올 수 있는지 물었어요.
      What grade are you in?|I'm in the sixth grade.|I'm twelve./I'm in Seoul./It's a class.|몇 학년인지 물었어요.
      When is the school festival?|It's on October 3rd.|It's in the gym./It's fun./It's a school.|축제가 언제인지 물었어요.
      What do you do on Chuseok?|I make songpyeon.|It's in fall./It's a full moon./Yes, I do.|추석에 하는 일을 물었어요.`),
    T('6영01-03', '빈칸에 올 말은?\n@', `
      January - _ - March|February|April/June/December|1월, 2월, 3월 순서예요.
      April - May - _|June|July/March/August|4월, 5월, 6월 순서예요.
      July - _ - September|August|October/June/April|7월, 8월, 9월 순서예요.
      October - _ - December|November|September/January/February|10월, 11월, 12월 순서예요.
      first - second - _|third|three/fourth/thirteen|첫째, 둘째, 셋째 순서예요.
      fourth - _ - sixth|fifth|five/fifteen/third|넷째, 다섯째, 여섯째 순서예요.`),
    T('6영02-07', BL, `
      My birthday is _ July 7th.|on|in/at/to|날짜 앞에는 on을 써요.
      Christmas is _ December.|in|on/at/to|달 앞에는 in을 써요.
      _ is your birthday?|When|Who/Where/How|언제인지 물을 때 When을 써요.
      I'm in the sixth _.|grade|birthday/month/date|학년은 grade예요.
      Children's Day is on _ 5th.|May|March/June/July|어린이날은 5월 5일이에요.
      Hangeul Day is on _ 9th.|October|August/May/December|한글날은 10월 9일이에요.`),
    T('6영01-04', '@', `
      My birthday is May 3rd. Jun's birthday is May 13th.~준의 생일은?|5월 13일|5월 3일/5월 30일/3월 13일|Jun's birthday is May 13th라서 5월 13일이에요.
      The music festival is on Friday, June 9th. It starts at 6.~축제는 몇 시에 시작하나요?|6시|9시/7시/5시|starts at 6은 6시에 시작한다는 뜻이에요.
      Come to our class party on December 20th! Bring your favorite snack.~가져올 것은?|간식|책/선물/카드|bring은 가져오다, snack은 간식이에요.
      Sports day is September 15th. If it rains, it is on the 16th.~비가 오면 언제 하나요?|9월 16일|9월 15일/9월 17일/10월 16일|If it rains는 비가 온다면이라는 뜻이에요.
      We have a field trip on April 8th. We visit a farm.~가는 곳은?|농장|박물관/공원/바다|We visit a farm은 농장에 간다는 뜻이에요.`),
    hear('6영01-04', '며칠인가요?', `
      My birthday is on March 2nd.|3월 2일|5월 2일/3월 12일/3월 7일
      When is your birthday? - It's on July 10th.|7월 10일|6월 10일/7월 1일/7월 20일
      It's August 15th.|8월 15일|8월 5일/4월 15일/8월 25일
      The party is on December 24th.|12월 24일|11월 24일/12월 14일/12월 4일
      It's May 1st today.|5월 1일|3월 1일/5월 3일/5월 11일
      The festival is on October 3rd.|10월 3일|10월 13일/9월 3일/10월 30일`),
    hear('6영01-04', '몇 월인가요?', `
      My birthday is in April.|4월|8월/5월/7월
      We go camping in August.|8월|4월/10월/6월
      School starts in March.|3월|5월/2월/9월
      It's snowy in January.|1월|2월/6월/7월`),
  ] },
  { id: '6-e-3', name: '앞으로 할 일', t: [
    T('6영02-07', RE, `
      What are you going to do tomorrow?|I'm going to play tennis.|I played tennis./It was fun./Yes, I am a player.|내일 할 일을 물었어요.
      What will you do this summer?|I'll go to the beach.|I went to the beach./It's hot./I like summer.|이번 여름 계획을 물었어요.
      Where are you going to go?|I'm going to go to Busan.|I went to Busan./At three./With my mom.|어디에 갈지 물었어요.
      How long will you stay there?|For three days.|At three o'clock./It's far./By train.|얼마나 머물지 물었어요.
      How will you get there?|By train.|For a week./In Busan./Tomorrow.|어떻게 갈지 물었어요.
      Who will you go with?|With my family.|By bus./In summer./For two days.|누구와 갈지 물었어요.
      Are you going to visit your aunt?|Yes, I am.|Yes, I do./Yes, I did./Yes, it is.|Are you로 물으면 I am으로 답해요.`),
    T('6영02-06', BL, `
      I'm _ to see a movie tomorrow.|going|go/went/goes|앞으로 할 일은 be going to로 말해요.
      I will _ my uncle next week.|visit|visited/visiting/visits|will 다음에는 visit을 그대로 써요.
      She _ going to make a cake.|is|are/am/will|she 다음에는 is를 써요.
      They are going to _ soccer.|play|played/playing/plays|going to 다음에는 play를 그대로 써요.
      I'll go camping _ weekend.|this|last/yesterday/ago|이번 주말은 this weekend예요.
      I _ study hard next year.|will|was/did/am|내년에 할 일이라 will을 써요.
      What _ you do tomorrow?|will|did/are/was|내일 일을 물을 때 will을 써요.`),
    T('6영01-03', '언제 일인가요?\n@', `
      I'm going to swim.|앞으로 할 일|이미 한 일/지금 하는 일/늘 하는 일|be going to는 앞으로 할 일을 말해요.
      I will call you later.|앞으로 할 일|이미 한 일/지금 하는 일/늘 하는 일|will은 앞으로 할 일을 말해요.
      I swam in the sea.|이미 한 일|앞으로 할 일/지금 하는 일/늘 하는 일|swam은 swim의 지난 일이에요.
      I'm swimming now.|지금 하는 일|앞으로 할 일/이미 한 일/늘 하는 일|now와 -ing는 지금 하는 일을 말해요.
      I swim every day.|늘 하는 일|앞으로 할 일/이미 한 일/지금 하는 일|every day는 날마다라는 뜻이에요.
      We visited a farm last week.|이미 한 일|앞으로 할 일/지금 하는 일/늘 하는 일|last week는 지난주예요.`),
    T('6영01-04', '@', `
      This winter, Jun is going to learn skiing. Mina is going to visit Jejudo.~미나의 계획은?|제주도 가기|스키 배우기/수영 배우기/책 읽기|스키를 배우는 사람은 준이고, 미나는 제주도에 가요.
      I'll go to Busan by train. I'll stay there for two days.~며칠 머물까요?|이틀|하루/사흘/일주일|for two days는 이틀 동안이라는 뜻이에요.
      Tomorrow is Mom's birthday. I'm going to make a card, and Dad will cook.~내가 할 일은?|카드 만들기|요리하기/선물 사기/노래하기|make a card는 카드를 만든다는 뜻이에요.
      I'm going to read ten books this month. I read three books.~더 읽을 책은 몇 권?|7권|3권/10권/13권|열 권 가운데 세 권을 읽어서 일곱 권이 남아요.
      We will plant trees on Saturday. Bring your gloves.~가져올 것은?|장갑|모자/나무/물|gloves는 장갑이에요.
      Sora will go camping. She'll swim and see stars at night.~소라가 밤에 할 일은?|별 보기|수영하기/요리하기/낚시하기|see stars at night는 밤에 별을 본다는 뜻이에요.`),
    hear('6영01-04', '무엇을 할 계획인가요?', `
      I'm going to visit my grandparents.|조부모님 찾아뵙기|친구 만나기/집에서 쉬기/여행 가기
      I'll learn to swim this summer.|수영 배우기|스키 배우기/바다 가기/춤 배우기
      What are you going to do? - I'm going to go camping.|캠핑 가기|쇼핑하기/낚시하기/등산하기
      We're going to clean the classroom.|교실 청소하기|교실 꾸미기/방 치우기/수업 듣기
      She will bake cookies tomorrow.|과자 굽기|빵 사기/책 읽기/요리책 사기
      He's going to play chess with his dad.|아빠와 체스 두기|형과 체스 두기/아빠와 운동하기/아빠와 요리하기`),
    hear('6영01-04', '어떻게 가나요?', `
      I'll go to Busan by train.|기차로|버스로/비행기로/자동차로
      We're going to Jejudo by plane.|비행기로|배로/기차로/버스로
      How will you get there? - By subway.|지하철로|버스로/택시로/걸어서
      It's near here. Let's walk.|걸어서|자전거로/지하철로/택시로`),
  ] },
  { id: '6-e-4', name: '아플 때', t: [
    wordKo('6영01-03', BODY), koWord('6영01-03', BODY),
    T('6영02-07', RE, `
      What's wrong?|I have a headache.|I'm a doctor./It's Monday./You're right.|어디가 아픈지 물었어요.
      I have a toothache.|Go see a dentist.|Eat some candy./Go to the bakery./Brush your hair.|이가 아프면 치과에 가요.
      I have a cold.|Drink warm water.|Eat ice cream./Go swimming./Open the window.|감기에 걸리면 따뜻한 물이 좋아요.
      I'm sick today.|That's too bad.|That's great!/Congratulations!/You're welcome.|안됐다고 위로하는 말이에요.
      Take this medicine.|Okay, thank you.|I'm a medicine./It's red./Good night, class.|약을 먹으라는 말이에요.
      Get some rest.|Thanks, I will.|I'm hungry./It's a test./No, it isn't.|좀 쉬라는 말이에요.
      Do you have a fever?|Yes, I do. I feel hot.|Yes, I am a fever./It's summer./I like it.|열이 있는지 물었어요.`),
    T('6영02-06', '어디가 아픈가요?\n@', `
      I ate too much pizza. I have a _.|stomachache|toothache/runny nose/cough|많이 먹어 배가 아프면 stomachache예요.
      My tooth hurts. I have a _.|toothache|stomachache/headache/cough|이가 아프면 toothache예요.
      My head hurts. I have a _.|headache|toothache/runny nose/stomachache|머리가 아프면 headache예요.
      My body is very hot. I have a _.|fever|toothache/cough/stomachache|몸이 뜨거우면 fever, 열이에요.
      I need a tissue. I have a _.|runny nose|toothache/headache/stomachache|휴지가 필요하면 콧물, runny nose예요.`),
    T('6영01-03', KO, `
      What's wrong?|무슨 일이에요?|무엇이 맞아요?/언제예요?/어디예요?
      I have a cold.|감기에 걸렸어요.|추워요./차가워요./얼음이 있어요.
      Take this medicine.|이 약을 드세요.|이 약을 버리세요./이 약을 사세요./약을 만드세요.
      Get some rest.|좀 쉬세요.|좀 뛰세요./좀 드세요./좀 웃으세요.
      That's too bad.|정말 안됐네요.|그건 나빠요./너무 많아요./정말 좋네요.
      I hope you get better soon.|빨리 낫기를 바라요.|빨리 오기를 바라요./더 크기를 바라요./곧 만나요.
      You should see a doctor.|병원에 가 보세요.|의사가 되세요./의사를 부르지 마요./텔레비전을 보세요.
      My leg hurts.|다리가 아파요.|다리가 길어요./팔이 아파요./다리가 튼튼해요.`, MEAN),
    T('6영02-06', BL, `
      I _ a headache.|have|am/do/is|아픈 곳을 말할 때 have를 써요.
      She _ a cold.|has|have/is/am|she 다음에는 has를 써요.
      What's _? You look sick.|wrong|right/good/happy|무슨 일인지 물을 때 What's wrong?이에요.
      Drink some _ water. (따뜻한)|warm|cold/dirty/ice|따뜻한은 warm이에요.
      Don't _ too many sweets.|eat|sleep/walk/wear|단것을 많이 먹지 말라는 말이에요.
      Take some _. (약)|medicine|music/picture/homework|약은 medicine이에요.`),
    T('6영01-04', '@', `
      Jun has a cold. He can't go to school today. He stays in bed.~준이 학교에 못 간 까닭은?|감기에 걸려서|이가 아파서/늦잠을 자서/비가 와서|has a cold는 감기에 걸렸다는 뜻이에요.
      Mina has a toothache. She ate a lot of candy.~미나가 많이 먹은 것은?|사탕|아이스크림/빵/과일|a lot of candy는 사탕을 많이라는 뜻이에요.
      My leg hurts, so I can't play soccer. I'll watch the game.~내가 할 일은?|경기 보기|축구하기/병원 가기/달리기|watch the game은 경기를 본다는 뜻이에요.
      The doctor said, “Take this medicine after meals.”~약은 언제 먹나요?|밥 먹은 뒤|밥 먹기 전/자기 전/일어나자마자|after meals는 밥 먹은 뒤라는 뜻이에요.
      I was sick yesterday, but I feel good today.~오늘은 어떤가요?|괜찮아요|아파요/졸려요/추워요|feel good은 몸이 괜찮다는 뜻이에요.`),
    hear('6영01-04', '어디가 아픈가요?', `
      What's wrong? - I have a headache.|머리|배/이/다리
      I have a stomachache.|배|머리/목/귀
      My tooth hurts.|이|눈/코/손
      I can't run. My leg hurts.|다리|팔/머리/배
      I have a cold and a runny nose.|감기|치통/복통/다친 손`),
    hear('6영01-04', '무엇을 하라고 하나요?', `
      I'm tired. - Go to bed early.|일찍 자기|일찍 일어나기/약 먹기/밥 먹기
      I have a cold. - Drink warm water.|따뜻한 물 마시기|찬물 마시기/손 씻기/창문 열기
      I have a toothache. - Go see a dentist.|치과 가기|학교 가기/사탕 먹기/이 닦기
      My hands are dirty. - Wash your hands.|손 씻기|손 들기/장갑 끼기/발 씻기
      Take this medicine and get some rest.|약 먹고 쉬기|약 먹고 운동하기/물 마시고 뛰기/밥 먹고 놀기`),
  ] },
  { id: '6-e-5', name: '견주어 말하기', t: [
    T('6영02-04', '견주는 말로 바꾸면?\n@', `
      tall|taller|tall/more tall/tallier|tall에 -er를 붙여 taller예요.
      fast|faster|fast/more fast/fastter|fast에 -er를 붙여 faster예요.
      big|bigger|biger/more big/bigg|big은 g를 한 번 더 써서 bigger예요.
      heavy|heavier|heavyer/more heavy/heavily|y를 i로 바꾸어 heavier예요.
      strong|stronger|strong/more strong/strongger|strong에 -er를 붙여 stronger예요.
      good|better|gooder/more good/best|good은 better로 바뀌어요.
      old|older|oldder/more old/oldier|old에 -er를 붙여 older예요.
      long|longer|longger/more long/longier|long에 -er를 붙여 longer예요.`),
    T('6영02-04', BL, `
      I'm taller _ you.|than|then/that/from|무엇보다 더 그렇다고 할 때 than을 써요.
      An elephant is _ than a dog.|bigger|smaller/shorter/lighter|코끼리는 개보다 커요.
      A cheetah is _ than a turtle.|faster|slower/weaker/older|치타는 거북보다 빨라요.
      A pencil is _ than a desk.|lighter|heavier/bigger/longer|연필은 책상보다 가벼워요.
      _ is taller, Jun or Mina?|Who|When/Where/How|누가 더 큰지 물을 때 Who를 써요.
      _ is heavier, a book or a bag?|Which|Who/When/How|어느 물건인지 물을 때 Which를 써요.
      Summer is _ than winter.|hotter|colder/cooler/snowier|여름은 겨울보다 더워요.
      My grandmother is _ than my mom.|older|younger/newer/faster|할머니는 엄마보다 나이가 많아요.`),
    T('6영01-04', '@', `
      Jun is taller than Mina. Mina is taller than Tom.~가장 큰 사람은?|준|미나/톰/모두 같아요|준, 미나, 톰 차례로 커요.
      Jun is taller than Mina. Mina is taller than Tom.~가장 작은 사람은?|톰|준/미나/모두 같아요|준, 미나, 톰 차례로 커요.
      My bag is heavier than yours. Amy's bag is heavier than mine.~가장 무거운 가방은?|에이미의 가방|내 가방/네 가방/모두 같아요|에이미, 나, 너 차례로 무거워요.
      The red car is faster than the blue car.~더 느린 차는?|파란 차|빨간 차/둘이 같아요/알 수 없어요|빨간 차가 더 빠르니 파란 차가 느려요.
      I'm twelve. My sister is nine. My brother is fifteen.~나이가 가장 많은 사람은?|남자 형제|나/여자 형제/모두 같아요|열다섯 살이 나이가 가장 많아요.
      The red pencil is 10 cm. The blue pencil is 15 cm.~Which is longer?|파란 연필|빨간 연필/둘이 같아요/알 수 없어요|15 cm가 10 cm보다 길어요.
      This hat is 5,000 won. That hat is 7,000 won.~Which is cheaper?|이 모자|저 모자/둘이 같아요/알 수 없어요|this hat이 5,000원으로 더 싸요.`),
    T('6영02-07', RE, `
      Who is taller, you or Jun?|Jun is taller than me.|I like Jun./Jun is my friend./Yes, I am.|누가 더 큰지 물었어요.
      Which is faster, a bus or a plane?|A plane is faster.|I go by bus./A bus is big./Yes, it is.|버스와 비행기 가운데 비행기가 빨라요.
      Are you older than Mina?|Yes, I am.|Yes, I do./Yes, she can./It's old.|Are you로 물으면 I am으로 답해요.
      Is your bag bigger than mine?|No, it's smaller.|No, I'm not./It's a bag./I'm bigger.|가방이 더 큰지 물었어요.
      Which do you like better, cats or dogs?|I like dogs better.|Yes, I do./They are cats./Dogs are big.|어느 쪽이 더 좋은지 물었어요.`),
    T('6영01-03', '맞으면 O, 틀리면 X예요.\n@', `
      A mouse is bigger than a cat.|X||쥐는 고양이보다 작아요. smaller가 맞아요.
      The sun is bigger than the moon.|O||해는 달보다 훨씬 커요.
      Ice is colder than hot tea.|O||얼음은 뜨거운 차보다 차가워요.
      A bike is faster than a plane.|X||자전거는 비행기보다 느려요. slower가 맞아요.
      A year is longer than a month.|O||한 해는 한 달보다 길어요.
      A feather is heavier than a stone.|X||깃털은 돌보다 가벼워요. lighter가 맞아요.`),
    hear('6영01-04', '누가, 무엇이 더 그런가요?', `
      Tom is taller than Jun.|톰이 더 크다|준이 더 크다/톰이 더 빠르다/준이 더 빠르다
      My dog is faster than your dog.|내 개가 더 빠르다|네 개가 더 빠르다/내 개가 더 크다/네 개가 더 크다
      Who is stronger? - Mina is stronger than me.|미나가 더 힘세다|내가 더 힘세다/미나가 더 크다/내가 더 빠르다
      The blue bag is heavier than the red bag.|파란 가방이 무겁다|빨간 가방이 무겁다/파란 가방이 작다/빨간 가방이 크다
      I'm younger than Amy.|에이미가 나이가 많다|내가 나이가 많다/에이미가 더 크다/내가 더 크다
      This book is older than that book.|이 책이 더 오래됐다|저 책이 더 오래됐다/이 책이 더 크다/저 책이 더 비싸다`),
  ] },
  { id: '6-e-6', name: '장래 희망', t: [
    picWord('6영02-02', JOBS), wordKo('6영01-03', JOBS), koWord('6영01-03', JOBS), hearKo('6영01-03', JOBS),
    T('6영01-03', '어떤 직업일까요?\n@', `
      This person helps sick animals.|vet|farmer/cook/painter|아픈 동물을 돌보는 사람은 수의사예요.
      This person flies a plane.|pilot|vet/singer/writer|비행기를 조종하는 사람은 조종사예요.
      This person makes food.|cook|actor/dancer/pilot|음식을 만드는 사람은 요리사예요.
      This person writes stories.|writer|painter/nurse/farmer|이야기를 쓰는 사람은 작가예요.
      This person grows rice and fruit.|farmer|cook/scientist/pilot|벼와 과일을 기르는 사람은 농부예요.
      This person puts out fires.|firefighter|police officer/teacher/doctor|불을 끄는 사람은 소방관이에요.
      This person teaches students.|teacher|singer/vet/actor|학생을 가르치는 사람은 교사예요.
      This person draws and paints pictures.|painter|dancer/writer/nurse|그림을 그리는 사람은 화가예요.`),
    T('6영02-07', RE, `
      What do you want to be?|I want to be a singer.|I want some water./I'm twelve./I like you.|무엇이 되고 싶은지 물었어요.
      Why do you want to be a vet?|I love animals.|I'm a vet./It's a dog./At the hospital.|수의사가 되고 싶은 까닭을 물었어요.
      Why do you want to be a cook?|I like cooking.|I'm hungry now./It's a cook./Yes, I do.|요리사가 되고 싶은 까닭을 물었어요.
      What does your father do?|He's a scientist.|He's at home./He's tall./He's fine.|아버지의 직업을 물었어요.
      I want to be a writer.|You can do it!|That's too bad./I'm sorry./No, you can't.|할 수 있다고 응원하는 말이에요.`),
    T('6영02-06', BL, `
      I want _ be a doctor.|to|for/at/in|되고 싶다고 할 때 want to be를 써요.
      What do you want to _?|be|am/is/are|to 다음에는 be를 그대로 써요.
      I like singing. I want to be a _.|singer|driver/baker/farmer|노래를 좋아해서 가수가 되고 싶어요.
      She _ to be a pilot.|wants|want/wanting/to want|she 다음에는 wants를 써요.
      I want to help sick _. I'll be a doctor.|people|cars/books/trees|의사는 아픈 사람을 도와요.`),
    hear('6영01-04', '무엇이 되고 싶어 하나요?', `
      I want to be a cook.|요리사|가수/작가/의사
      I like animals. I want to be a vet.|수의사|동물원 사육사/농부/간호사
      What do you want to be? - A scientist.|과학자|예술가/수학 교사/의사
      My sister wants to be a firefighter.|소방관|경찰관/군인/무용수
      I love drawing. I want to be a painter.|화가|작가/배우/디자이너`),
  ] },
  { id: '6-e-7', name: '일의 순서', t: [
    T('6영01-06', '가장 먼저 한 일은?\n@', `
      I got up. Then I washed my face. After that, I had breakfast.|일어나기|세수하기/아침 먹기/이 닦기|Then과 After that은 그다음 일을 말해요.
      First, I did my homework. Next, I played games.|숙제하기|게임하기/저녁 먹기/잠자기|First는 첫 번째 일을 말해요.
      We went to the zoo. Then we ate lunch. We came home at 5.|동물원 가기|점심 먹기/집에 오기/저녁 먹기|동물원에 먼저 가고 점심을 먹었어요.
      Before breakfast, I walked my dog.|개 산책시키기|아침 먹기/씻기/학교 가기|Before breakfast는 아침 먹기 전이에요.
      After dinner, I read a book. Then I went to bed.|저녁 먹기|책 읽기/잠자기/숙제하기|After dinner는 저녁 먹은 뒤예요.
      First, Mina cleaned her room. Then she met Jun.|방 치우기|준 만나기/책 읽기/요리하기|First는 첫 번째 일을 말해요.`),
    T('6영01-06', '가장 나중에 한 일은?\n@', `
      I had dinner. Then I brushed my teeth and went to bed.|잠자기|저녁 먹기/이 닦기/씻기|저녁, 이 닦기, 잠자기 차례예요.
      First, we bought tickets. Next, we saw a movie. Last, we ate pizza.|피자 먹기|표 사기/영화 보기/집에 가기|Last는 마지막 일을 말해요.
      I played soccer after I did my homework.|축구하기|숙제하기/밥 먹기/잠자기|after 뒤의 숙제가 먼저 한 일이에요.
      Before I went to school, I had breakfast.|학교 가기|아침 먹기/일어나기/숙제하기|before 뒤의 학교 가기가 나중 일이에요.
      Jun swam in the sea. Then he made a sandcastle. Finally, he took a picture.|사진 찍기|수영하기/모래성 쌓기/점심 먹기|Finally는 마지막 일을 말해요.
      Wash the apples. Cut them. Then eat them.|사과 먹기|사과 씻기/사과 자르기/사과 사기|씻고, 자르고, 먹는 차례예요.`),
    T('6영02-05', '빈칸에 알맞은 말은?\n@', `
      라면 끓이기: _, boil water.|First|Last/Finally/After|첫 번째 할 일은 First로 시작해요.
      First, wash your hands. _, cook.|Then|First/Before/Yesterday|그다음 일은 Then으로 이어요.
      First, stop. Next, look. _, cross the street.|Finally|First/Before/Early|마지막 일은 Finally로 말해요.
      Wash your hands _ you eat.|before|after/last/next|손은 먹기 전에 씻으니 before예요.
      Brush your teeth _ you eat.|after|before/first/last|이는 먹은 뒤에 닦으니 after예요.
      _ do you make a sandwich? First, get some bread.|How|Who/Where/When|만드는 방법을 물을 때 How를 써요.`),
    T('6영01-06', '@', `
      샌드위치: Get some bread. Put cheese on it. Eat it.~치즈를 넣은 다음에는?|먹기|빵 준비하기/치즈 사기/손 씻기|치즈를 넣고 나서 Eat it이에요.
      Plant a seed. Water it every day. A flower comes up.~씨를 심은 다음에는?|물 주기|꽃 꺾기/씨 사기/땅 파기|심고, 물을 주고, 꽃이 나와요.
      Take the bus. Get off at the park. Walk to the museum.~버스에서 내린 다음에는?|박물관까지 걷기|버스 타기/공원에서 놀기/집에 가기|공원에서 내려 박물관까지 걸어요.
      Draw a star. Cut it out. Color it yellow.~별을 자르기 전에 할 일은?|별 그리기|색칠하기/별 붙이기/종이 접기|그리고, 자르고, 색칠하는 차례예요.
      Mix the eggs and milk. Heat the pan. Pour it in.~팬을 데우기 전에 할 일은?|달걀과 우유 섞기|팬에 붓기/그릇 씻기/먹기|섞고, 데우고, 붓는 차례예요.
      Open the box. Take out the robot. Push the red button.~로봇을 꺼낸 다음에는?|빨간 단추 누르기|상자 열기/상자 닫기/로봇 씻기|꺼낸 다음 빨간 단추를 눌러요.`),
    hear('6영01-06', '가장 먼저 한 일은?', `
      First, I had lunch. Then I played tennis.|점심 먹기|테니스 치기/숙제하기/잠자기
      I went to the bank. Then I went to the bakery.|은행 가기|빵집 가기/학교 가기/집에 가기
      Before dinner, I did my homework.|숙제하기|저녁 먹기/텔레비전 보기/설거지하기
      I got up, and I drank some water.|일어나기|물 마시기/밥 먹기/세수하기
      First, wash the tomatoes. Next, cut them.|토마토 씻기|토마토 자르기/토마토 먹기/토마토 사기`),
    hear('6영01-06', '가장 나중에 한 일은?', `
      I cleaned my room. Then I read a book.|책 읽기|방 치우기/잠자기/숙제하기
      First, we swam. Next, we had lunch. Last, we took pictures.|사진 찍기|수영하기/점심 먹기/집에 가기
      After school, I went to the library.|도서관 가기|학교 가기/책 사기/숙제하기
      She made a card. Then she gave it to her mom.|엄마에게 주기|카드 만들기/카드 사기/케이크 굽기
      I had dinner and then walked my dog.|개 산책시키기|저녁 먹기/저녁 만들기/개 씻기기`),
  ] },
  { id: '6-e-8', name: '중심 내용 찾기', t: [
    T('6영01-05', '무엇에 관한 글인가요?\n@', `
      I get up at 7. I go to school at 8. I play soccer after school.|나의 하루|나의 가족/나의 방/나의 꿈|아침부터 방과 후까지 하는 일을 말해요.
      My dad is a pilot. My mom is a writer. My sister is a student.|우리 가족|우리 학교/나의 친구/나의 하루|아빠, 엄마, 여자 형제를 소개해요.
      I want to be a vet. I love animals. I'll study hard.|나의 꿈|나의 동물/나의 학교/나의 취미|되고 싶은 직업을 말해요.
      In spring, it's warm. In summer, it's hot. In winter, it snows.|계절과 날씨|학교 행사/여름 방학/눈사람|계절마다 다른 날씨를 말해요.
      Don't run in the hall. Be quiet in the library. Line up for lunch.|학교 규칙|학교 음식/학교 위치/도서관 책|학교에서 지킬 일을 말해요.
      Turn off the light. Don't use paper cups. Walk to school.|지구 지키기|건강 지키기/물건 사기/학교 소개|지구를 아끼는 방법을 말해요.
      Eat vegetables. Exercise every day. Go to bed early.|건강하게 지내기|요리하기/운동 경기/채소 기르기|건강에 좋은 습관을 말해요.
      I went to Jejudo last week. I saw the sea and ate fish. It was fun.|제주도 여행|바다 동물/낚시 방법/여름 날씨|지난주에 다녀온 여행 이야기예요.
      Hanbok is Korean clothing. It is colorful. We wear it on Seollal.|한복|설날 음식/한국 노래/색깔 이름|한국의 옷 한복을 소개해요.
      Coco is my dog. He is brown. He likes to play with a ball.|나의 개|나의 공/나의 고양이/나의 친구|개 코코를 소개해요.`),
    T('6영01-05', '글의 제목으로 알맞은 것은?\n@', `
      I like to draw. I draw every weekend. Drawing makes me happy.|My Hobby|My House/My Teacher/My Lunch|취미인 그리기 이야기예요.
      My best friend is Jun. He is kind and funny. We play together.|My Best Friend|My Best Food/My School/My Dream|가장 친한 친구 이야기예요.
      Go straight. Turn left at the bank. The park is on your right.|How to Get to the Park|How to Make a Park/My Park/A Big Bank|공원에 가는 길을 알려 줘요.
      First, wash the fruit. Next, cut it. Then mix it in a bowl.|How to Make Fruit Salad|How to Buy Fruit/My Favorite Bowl/Fruit Colors|과일샐러드를 만드는 차례예요.
      My room has a bed and a desk. There is a big map on the wall.|My Room|My Map/My Bedtime/My Class|방에 있는 것을 말해요.
      Come to my birthday party! It's on Friday at 3. We'll eat cake.|A Birthday Party|A Cake Shop/My Friday/A School Day|생일잔치에 초대하는 글이에요.
      It was rainy. I lost my umbrella and missed the bus.|A Bad Day|A New Bus/A Sunny Day/My Umbrella|안 좋은 일이 이어진 날이에요.`),
    T('6영01-05', '글을 쓴 까닭은?\n@', `
      Dear Amy, Thank you for the nice gift. I love it. Jun|고마움 전하기|사과하기/초대하기/길 알려 주기|Thank you로 고마움을 전해요.
      Dear Sora, I'm sorry I broke your cup. Mina|사과하기|축하하기/고마움 전하기/부탁하기|I'm sorry로 미안함을 전해요.
      Come to our school concert! It's on May 20th at 6.|초대하기|사과하기/물건 팔기/고마움 전하기|음악회에 오라고 초대해요.
      Lost cat! She is white with blue eyes. Please call me.|고양이 찾기|고양이 팔기/고양이 소개하기/고양이 자랑하기|잃어버린 고양이를 찾는 글이에요.
      Happy birthday, Dad! You are the best. Love, Jun|생일 축하하기|사과하기/부탁하기/길 묻기|Happy birthday로 축하해요.
      Mom, can you buy some milk? I want to make pancakes.|부탁하기|사과하기/축하하기/초대하기|Can you로 부탁해요.`),
    T('6영01-10', '@', `
      In Korea, we bow to say hello. In some countries, people shake hands.~무엇이 다른가요?|인사 방법|먹는 음식/입는 옷/사는 집|나라마다 다른 인사 방법을 말해요.
      In Korea, we eat with a spoon and chopsticks. In India, some people eat with their hands.~무엇이 다른가요?|먹는 방법|인사 방법/노는 방법/자는 시각|나라마다 다른 먹는 방법을 말해요.
      It's July. It's summer in Korea, but it's winter in Australia.~무엇이 다른가요?|계절|날짜/말/음식|같은 7월이지만 계절이 달라요.`),
    hear('6영01-05', '무엇에 관한 이야기인가요?', `
      My favorite food is bibimbap. It's healthy and delicious.|좋아하는 음식|좋아하는 운동/건강한 습관/요리 방법
      I like Saturdays. I play with my friends.|좋아하는 요일|좋아하는 과목/친구의 생일/학교 가는 날
      My school is small. There are sixty students.|우리 학교|우리 마을/우리 가족/친한 친구
      It's raining. Take your umbrella and wear your boots.|비 오는 날 준비|눈 오는 날 놀이/우산 사기/신발 정리
      I'm going to visit Busan this summer. I'll swim in the sea.|여름 계획|지난 여행/수영 배우기/부산 음식
      Save water. Turn off the tap when you brush your teeth.|물 아끼기|이 닦는 방법/물 마시기/불 끄기`),
  ] },
];
