// 처음 화면 기본 기능: 방문 수, 알려 주기, 주소 QR, 앱 설치하기
import { $, toast, copy, qrSvg, api, HOME } from './util.js';
const ua = navigator.userAgent, kakao = /KAKAOTALK/i.test(ua), ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), samsung = /SamsungBrowser/i.test(ua), android = /Android/i.test(ua);
const dlg = $('#dlg'); export const sheet = h => { dlg.className = ''; dlg.onclose = null; dlg.innerHTML = h; if (!dlg.open) dlg.showModal(); dlg.querySelectorAll('[data-x]').forEach(b => b.onclick = () => dlg.close()); };

// 카톡 같은 앱으로 보낸다. 보내기 창이 없으면 글을 복사한다
export async function share(text, url) {
  if (navigator.share) try { return await navigator.share({ title: '풀랑말랑', text, url }); } catch (e) { if (e.name === 'AbortError') return; }
  copy(`${text}\n${url}`, '보낼 글을 복사했어요. 카톡에 붙여 넣어 주세요');
}

// ---- 방문 수: 사이트를 열어 처음 화면을 볼 때 한 번 센다 (안에서 왔다 갔다 하는 것은 세지 않는다)
let counted = false;
export async function visit() { if (counted) return; counted = true; try { const v = await api('visit', 'POST'), n = x => Number(x).toLocaleString('ko-KR'); $('#visits').textContent = `오늘의 입장 ${n(v.today)} · 누적 입장 ${n(v.total)}`; } catch {} }

// ---- 앱 설치하기
let ask = null; const on = matchMedia('(display-mode: standalone)'), installed = () => on.matches || navigator.standalone === true, draw = () => $('#install').hidden = installed();
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; }); addEventListener('appinstalled', () => { ask = null; $('#install').hidden = true; toast('앱을 설치했어요'); });
const HOW = () => kakao ? ['카카오톡 안에서는 설치할 수 없어요', ios ? ['오른쪽 아래 공유 버튼이나 점 세 개를 눌러요', '"Safari로 열기"를 눌러요', '열린 화면에서 앱 설치하기를 다시 눌러요'] : ['오른쪽 위나 아래에 있는 점 세 개를 눌러요', '"다른 브라우저로 열기"를 눌러요', '열린 화면에서 앱 설치하기를 다시 눌러요']]
  : ios ? ['아이폰과 아이패드에 설치해요', ['공유 버튼(네모에서 화살표가 위로 나온 모양)을 눌러요', '"홈 화면에 추가"를 눌러요', '"추가"를 눌러요']]
  : samsung ? ['삼성 인터넷에서 설치해요', ['아래쪽 줄 세 개 버튼을 눌러요', '"현재 페이지 추가"를 눌러요', '"홈 화면"을 눌러요']]
  : android ? ['안드로이드 폰에 설치해요', ['오른쪽 위 점 세 개를 눌러요', '"홈 화면에 추가"나 "앱 설치"를 눌러요', '"설치"를 눌러요']]
  : ['컴퓨터에 설치해요', ['크롬이나 엣지로 이 주소를 열어요', '주소창 오른쪽 끝의 설치 버튼을 눌러요', '버튼이 없으면 점 세 개 메뉴에서 설치를 찾아요']];
async function install() {
  if (ask) { const e = ask; ask = null; e.prompt(); if ((await e.userChoice).outcome === 'accepted') return; draw(); return; }
  const [t, l] = HOW(); sheet(`<h2>${t}</h2><ol class="how">${l.map(x => `<li>${x}</li>`).join('')}</ol><div class="row">${kakao ? '<button class="btn s" id="cpA">주소 복사하기</button>' : ''}<button class="btn w s" data-x>닫기</button></div>`); if (kakao) $('#cpA').onclick = () => copy(HOME, '주소를 복사했어요');
}

$('#tell').onclick = () => share('말랑이가 되어 다 같이 푸는 3D 퀴즈 게임이에요. 로그인 없이 바로 해 볼 수 있어요!', HOME);
$('#homeQr').onclick = () => { sheet(`<h2>카메라로 찍어서 열어요</h2><div class="solo">${qrSvg(HOME, '풀랑말랑 주소 QR 코드')}<p>${HOME.replace(/^https?:\/\/|\/$/g, '')}</p></div><div class="row"><button class="btn s" id="cpH">주소 복사하기</button><button class="btn w s" data-x>닫기</button></div>`); $('#cpH').onclick = () => copy(HOME, '주소를 복사했어요'); };
$('#install').onclick = install; on.addEventListener?.('change', draw); draw();
try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch {}      // 막힌 곳(미리 보기 틀 안)에서는 그냥 넘어간다
