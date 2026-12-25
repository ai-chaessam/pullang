// 허락 없이 다른 주소에 그대로 옮긴 사본에서는 열리지 않는다. 우리 주소, 배포 확인 주소, 내 컴퓨터에서만 연다
const h = location.hostname;
if (!/(^|\.)chaessam\.com$|^(.+-)?pullang\.[\w-]+\.workers\.dev$|^localhost$|^127\.|^\[::1\]$/.test(h)) {
  document.body.innerHTML = '<main style="max-width:560px;margin:18vh auto;padding:0 24px;text-align:center"><h1>여기는 풀랑말랑이 아니에요</h1><p>허락 없이 옮긴 사본이라 열리지 않아요. 진짜 풀랑말랑에서 만나요.</p><p><a class="btn" href="https://pullang.chaessam.com">풀랑말랑으로 가기</a></p></main>';
  throw new Error('copy');
}
