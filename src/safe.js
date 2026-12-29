import { DurableObject } from 'cloudflare:workers';
// 학생 이름을 여는 열쇠를 두는 창고. 처음 쓸 때 한 번 뽑아서 계속 쓴다. 이 열쇠를 지우면 저장한 이름을 아무도 열 수 없다. 밖으로 내보내거나 기록에 남기지 않는다.
export class Safe extends DurableObject { async key() { let k = await this.ctx.storage.get('key'); if (!k) await this.ctx.storage.put('key', k = crypto.getRandomValues(new Uint8Array(32))); return k; } }
