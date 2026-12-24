// 아이폰은 영상을 조각으로 나눠 받아야 재생한다. 정적 파일은 통째로만 나와서 여기서 잘라 준다
export async function part(req, res) {
  const h = new Headers(res.headers); if (!res.ok) return res; h.set('accept-ranges', 'bytes'); h.set('cache-control', 'public, max-age=86400');
  const m = (req.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/); if (!m || !(m[1] + m[2])) return new Response(req.method === 'HEAD' ? null : res.body, { headers: h });
  const all = await res.arrayBuffer(), n = all.byteLength, a = m[1] ? +m[1] : Math.max(0, n - m[2]), b = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a > b) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${n}` } });
  h.set('content-range', `bytes ${a}-${b}/${n}`); h.set('content-length', b - a + 1); return new Response(req.method === 'HEAD' ? null : all.slice(a, b + 1), { status: 206, headers: h });
}
