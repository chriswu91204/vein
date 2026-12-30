// 模擬拍賣會（伺服器）：植物不變已售出、不成立訂單、不鎖賣場、不廣播；正式場照舊
const fs = require('fs'), path = require('path'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const src = fs.readFileSync(path.join(__dirname, '../../push/index.js'), 'utf8');
const blk = src.slice(src.indexOf('const GR_PRIZES'), src.indexOf('exports._gr'));
const adv = src.slice(src.indexOf('async function lvAdvance'), src.indexOf('const LV_GATHER'));
const fin = src.slice(src.indexOf('async function lvFinalize'), src.indexOf('exports.liveDone'));
function mkDb(D, lots) { const doc = p => ({ path: p, collection: c => ({ doc: id => doc(p + '/' + c + '/' + id) }), async get() { return { exists: p in D, data: () => D[p] }; }, async update(v) { if (!(p in D)) throw new Error('no doc ' + p); D[p] = { ...(D[p] || {}), ...v }; }, async set(v) { D[p] = { ...v }; } });
  return { D, doc, collection: c => ({ where() { return this; }, async get() { return { docs: (lots || []).map(l => ({ id: l.id, data: () => l })) }; } }),
    async runTransaction(fn) { const ops = []; const out = await fn({ get: r => r.get(), update: (r, v) => ops.push(['u', r, v]), set: (r, v) => ops.push(['s', r, v]) }); for (const [t, r, v] of ops) { const o = t === 's' ? {} : { ...(D[r.path] || {}) }; for (const [k, x] of Object.entries(v)) o[k] = x && x.__inc ? (+o[k] || 0) + x.__inc : x; D[r.path] = o; } return out; } }; }
const admin = { firestore: { FieldValue: { increment: n => ({ __inc: n }) } } };
const mkAdv = (db, pushes) => new Function('db', 'admin', 'lvArrange', 'lvLots', 'push', 'logger', 'require', 'LV_GAP', blk + '\n' + adv + '; return lvAdvance;')(db, admin, async () => {}, async () => [], async (u, t, b) => pushes.push([u, t, b]), { warn() {} }, require, 5000);
const mkFin = (db, pushes) => new Function('db', 'push', 'logger', 'twNum', fin + '; return lvFinalize;')(db, async (u, t, b) => pushes.push([u, t, b]), { error() {}, warn() {} }, v => +v || 0);
const GR = { on: true, by: 'S1', mode: 'slot', prizes: [{ t: 'AirPods', ic: 'box' }, { t: '科培基', ic: 'box' }] };
const base = (sim, now) => ({ 'lives/E1': { phase: 'on', startAt: 1, ordered: true, sim, gr: GR, cur: { lid: 'L1', pid: 'P1', shop: 'S1', i: 0, top: { uid: 'S1', amt: 900 }, n: 3, endsAt: now - 10 } }, 'lives/E1/lots/L1': { status: 'live' }, 'lives/E1/gsec/cfg': { p: 1000, w: [1, 1] }, 'shops/S1/plants/P1': { status: 'available' } });
(async () => {
  for (const sim of [true, false]) { const now = Date.now(), D = base(sim, now), db = mkDb(D), P = []; await mkAdv(db, P)('E1');
    const L = D['lives/E1/lots/L1'], pl = D['shops/S1/plants/P1'];
    ok(L.status === 'sold' && L.gift && L.gift.t, (sim ? '模擬' : '正式') + '：照樣結標、小遊戲照常抽（' + (L.gift && L.gift.t) + '）');
    ok(sim ? pl.status === 'available' && !pl.buyer : pl.status === 'sold' && pl.buyer === 'S1', sim ? '模擬：植物沒有變成已售出、沒有轉給得標者' : '正式：植物變成已售出（對照組）'); }
  // 結算：模擬不成立訂單
  for (const sim of [true, false]) { const D = { 'lives/E1': { title: 'T', sim, phase: 'done' }, 'data/users/S1/bank': { a: 1 } }, lots = [{ id: 'P1', pid: 'P1', shop: 'S1', status: 'sold', winner: 'U2', final: 900, gift: { k: 'p0', t: 'AirPods' } }];
    const db = mkDb(D, lots), P = []; await mkFin(db, P)('E1'); const orders = Object.keys(D).filter(k => /\/orders\//.test(k)), deals = Object.keys(D).filter(k => /^deals\//.test(k));
    ok(D['lives/E1'].finalized === true, (sim ? '模擬' : '正式') + '：結算完成');
    ok(sim ? !orders.length && !deals.length && !P.length : orders.length === 1 && (D[orders[0]].gifts || []).length === 1, sim ? '模擬：沒有訂單、沒有交易紀錄、沒有推播' : '正式：成立 1 筆訂單（含獎品）'); }
  // 其他把關（看程式）
  ok(/if \(!l\.shop \|\| !l\.pid \|\| l\.sim\) return;/.test(src), '模擬拍品不鎖賣場裡的植物');
  ok(/if \(e\.sim\) return l\.sim \? undefined : no\('模擬拍賣會不開放報名'\)/.test(src), '模擬場不開放一般報名');
  ok(/!e\.bcast && !e\.sim && !e\.hidden/.test(src), '模擬／隱藏場不會廣播「集合囉」給所有人');
  ok(/cur\.shop === b\.uid && !e\.sim/.test(src), '模擬場賣家自己也能出價測試');
  ok(/if \(!e\.sim\) for \(const \[u, A\] of by\)/.test(src), '模擬場不推播「拍賣順序出爐」給賣家');
  console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })();
