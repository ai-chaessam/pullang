# 소리 만들기

- `make.py` 효과음 117가지를 만들어 `sfx.mp3`(함께 쓰는 소리), `kart.mp3`(카트), `snow.mp3`(눈싸움), `octo.mp3`(대왕 문어), `hide.mp3`(유령 저택), `gulp.mp3`(꿀꺽 말랑이), `cook.mp3`(말랑 분식집), `moon.mp3`(달나라), `loops.mp3`(엔진, 미끄러짐, 바람, 분사)와 자리표 `sfx.json` 을 낸다. 녹음한 소리, 악기, 셈으로 만든 소리를 겹치고, 귀에 들리는 크기를 맞춘다.
- `music.py` 배경음악에서 되돌아가는 자리를 찾고, 크기를 맞추고, 앞뒤를 0.15초씩 겹쳐 끊기지 않게 한다.
- 화면에서는 `public/js/audio.js` 가 쓴다. 효과음을 더하면 `make.py` 에 `@snd('이름', 크기)` 로 적고 다시 만든다. 곡을 바꾸면 `audio.js` 의 `TUNES` 에 한 바퀴 길이를 적는다. 파일을 바꾸면 `sw.js` 의 `CACHE` 숫자를 올린다.

```bash
apt-get install -y ffmpeg fluidsynth fluid-soundfont-gm
```

```bash
pip install numpy scipy librosa pyloudnorm mido soundfile
```

```bash
SND=<재료 폴더> python tools/sound/make.py public/audio
```

뒤에 `--snow`, `--octo`, `--hide`, `--gulp`, `--cook`, `--moon` 을 붙이면 그 맵 소리만 다시 만든다.

```bash
python tools/sound/music.py <곡 폴더> <만든 곡을 둘 폴더>
```

`notes.py` 는 음악 문제에 쓰는 악기 소리 묶음(`notes.mp3`)을 만들고 자리표를 `sfx.json` 의 `notes` 에 적는다. 화면에서는 `audio.js` 의 `Sound.notes` 가 `core/tune.js` 의 악보 글을 읽어 음높이를 맞춰 튼다.

## 출처
모두 CC0(누구나 자유롭게 쓸 수 있음)이고 opengameart.org 에서 받았다. 악기는 FluidR3 GM 사운드폰트(MIT)다. 이름을 밝힐 의무는 없지만 고마워서 적어 둔다.

| 쓰는 곳 | 곡 | 주소(opengameart.org/content/) |
|---|---|---|
| 대기실 | Somewhere in the Elevator | somewhere-in-the-elevator |
| 바닥 무너지기 | Flowerbed Fields | flowerbed-fields-loop |
| 문 뚫고 달리기 | Sky Blue Street | sky-blue-street |
| 구르는 통 건너기 | Wacky Workings | wacky-workings |
| 마지막 한 마리 | Children's March Theme | childrens-march-theme |
| 꼬리 뺏기 | Synesthesia | synesthesia |
| 우리 반 숲속 마을 | Good Morning (Cakeflaps, 고를 수 있는 조건 가운데 CC0) | good-morning |
| 눈싸움 대작전 | Happy synths loop with slight christmas feeling (Snabisch) | happy-synths-loop-with-slight-christmas-feeling |
| 대왕 문어 대소동 | Pirate's Orchestra | pirates-orchestra-208 |
| 유령 저택 숨바꼭질 | Spooky Waltz (4 Music Box Tracks) | 4-music-box-tracks |
| 꿀꺽 말랑이 | Urban Theme | urban-theme |
| 말랑 분식집 대소동 | Fool's Philosophy | fools-philosophy |
| 달나라 땅따먹기 | Starlight City (food_please) | starlight-city-loop-included |
| 말랑 카트, 마지막 경주 | Blossom Mountain, Climax | blossom-mountainremake |

효과음 재료: 12-coin-sound-effects, boiling-water-loops, 100-cc0-sfx, 7-eating-crunches, 40-cc0-water-splash-slime-sfx, interface-sounds(Kenney), some-sounds-0(카트 엔진), swishes-sound-pack, balloon-sounds, pop-sounds, spring-sounds, impact, 4-dry-snow-steps, 9-wet-snow-steps, rocket-engine, thruster, boost-or-launch-or-thruster-sound-effect
