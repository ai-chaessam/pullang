// 배포할 때 작게 담은 3D 모형(tools/pack.mjs)을 푼다. three 를 쓰지 않아서 시험에서도 부를 수 있다.
// 돌려주는 것: [{ name, index, main, low, position, normal, uv, color }]  index 의 앞 main 개는 진짜 모양, 뒤 low 개는 그림자와 먼 곳에 쓰는 간단한 모양
export const packed = b => { const h = new Uint8Array(b, 0, 4); return h[0] === 80 && h[1] === 76 && h[2] === 77 && h[3] === 49; };      // PLM1
async function inflate(b) {
  if (globalThis.DecompressionStream) return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  return (await import('fflate')).unzlibSync(b);      // 옛 브라우저(아이패드 16.4 앞)
}
export async function unpack(b) {
  const d = await inflate(new Uint8Array(b, 4)), n = d[0] | d[1] << 8 | d[2] << 16, head = JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + n))); let at = 4 + n;
  // 한 줄을 푼다: 아래 바이트와 위 바이트를 합치고, 앞 값에 차이를 더한다
  const lane = (v, f) => { const lo = at, hi = at + v; at += v * 2; let a = 0; for (let i = 0; i < v; i++) { const z = d[lo + i] | d[hi + i] << 8; a = a + (z >>> 1 ^ -(z & 1)) & 65535; f(i, a); } };
  const real = (v, k, [o, s]) => { const r = new Float32Array(v * k); for (let c = 0; c < k; c++) { const p = o[c], q = s[c]; lane(v, (i, a) => { r[i * k + c] = p + a * q; }); } return r; };
  return head.map(m => {
    const all = m.i + m.l, index = new Uint16Array(all), lo = at, hi = at + all; at += all * 2; let top = 0; for (let i = 0; i < all; i++) { const v = top - (d[lo + i] | d[hi + i] << 8); index[i] = v; if (v === top) top++; }
    const position = real(m.v, 3, m.p), A = new Uint16Array(m.v), normal = new Float32Array(m.v * 3); lane(m.v, (i, a) => { A[i] = a; }); lane(m.v, (i, b) => { let x = A[i] / 2047 - 1, y = b / 2047 - 1; const z = 1 - Math.abs(x) - Math.abs(y), t = Math.max(-z, 0); x += x < 0 ? t : -t; y += y < 0 ? t : -t; const l = 1 / Math.hypot(x, y, z); normal[i * 3] = x * l; normal[i * 3 + 1] = y * l; normal[i * 3 + 2] = z * l; });
    const uv = m.u && real(m.v, 2, m.u); let color; if (m.c) { color = new Float32Array(m.v * 3); const q = m.c === 1 ? 1.6 / 65025 : 1 / 1046529; for (let c = 0; c < 3; c++) lane(m.v, (i, a) => { color[i * 3 + c] = a * a * q; }); }
    return { name: m.n, index, main: m.i, low: m.l, position, normal, uv, color };
  });
}
