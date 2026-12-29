// 방을 언제 재울까. 방은 켜 둔 시간만큼 돈이 들어서, 수업이 끝나고 아무도 안 쓰는 방은 일찍 닫는다. 방 코드는 그대로 살아 있어 다시 들어오면 깨어난다.
// same: 지금 화면이 되었거나 마지막으로 누가 들어온 뒤로 지난 시간, still: 아무도 화면을 건드리지 않은 시간(기기가 ping 에 a 를 붙여 알린다)
const MIN = 60e3;
export function tired({ phase, hold }, played, same, still) {
  if (phase === 'end') return same > 30 * MIN || (same > 10 * MIN && still > 10 * MIN);                   // 결과 화면. 닫혀도 결과는 기기에 남는다(net.js 의 nap)
  if (phase === 'lobby') return same > 30 * MIN || (played && same > 20 * MIN && still > 20 * MIN);       // 대기실. QR 을 띄워 두고 기다리는 때가 있으니 첫 판 전에는 넉넉히 둔다
  return phase === 'reveal' && !!hold && still > 30 * MIN;                                                // 설명하려고 멈춘 채 잊은 방
}
