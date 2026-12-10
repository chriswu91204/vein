// 交換禮物：管理員指定配對 → 配對結果（node，假資料庫）
const path = require('path'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
function fakeDb(seed) { const D = JSON.parse(JSON.stringify(seed));
  const doc = p => ({ id: p.split('/').pop(), async get() { return { exists: p in D, data: () => D[p], id: p.split('/').pop() }; }, async set(v, o) { D[p] = o && o.merge ? { ...(D[p] || {}), ...v } : v; }, async update(v) { D[p] = { ...(D[p] || {}), ...v }; } });
  const col = c => ({ where(k, op, v) { const self = this; return { async get() { const docs = Object.keys(D).filter(p => p.startsWith(c + '/') && p.split('/').length === 2 && D[p][k] === v).map(p => ({ id: p.split('/')[1], data: () => D[p] })); return { docs, empty: !docs.length, forEach: f => docs.forEach(f) }; }, limit() { return this; } }; },
    async get() { const docs = Object.keys(D).filter(p => p.startsWith(c + '/') && p.split('/').length === 2).map(p => ({ id: p.split('/')[1], data: () => D[p] })); return { docs, forEach: f => docs.forEach(f) }; } });
  return { D, doc, collection: col, batch() { const ops = []; return { set(r, v) { ops.push([r, v]); }, async commit() { for (const [r, v] of ops) await r.set(v); } }; },
    async runTransaction(fn) { return fn({ get: r => r.get(), update: (r, v) => r.update(v) }); } };
}
const run = async (n, fix) => { const seed = { 'xg/main': { phase: 'reg', matchNow: false, shipBy: 1 } };
  for (let i = 0; i < n; i++) seed['xgE/u' + i] = { status: 'ok', name: 'g' + i, val: i * 100, ship: { name: 'a', phone: '1', k: 'x', place: 'p' } };
  seed['xgE/nos'] = { status: 'ok', name: 'x', val: 1, ship: {} };
  if (fix) seed['xgFix/main'] = { pairs: fix };
  const db = fakeDb(seed); let H;
  const X = require(path.join(__dirname, '../../push/xmas.js'))({ db, push: async () => {}, displayName: async u => u, logger: { warn() {}, info() {} }, onDocumentWritten: (a, f) => f, onSchedule: (a, f) => f });
  await X.xmasCfg({ data: { before: { data: () => ({ phase: 'reg' }) }, after: { data: () => ({ phase: 'reg', matchNow: true }) } } });
  const P = {}; Object.keys(db.D).filter(k => k.startsWith('xgPair/')).forEach(k => P[k.slice(7)] = db.D[k]); return { P, D: db.D }; };
(async () => {
  for (let t = 0; t < 30; t++) { const fix = { u0: 'u5', u5: 'u0', u1: 'u2' }; const { P, D } = await run(8, fix);
    const ks = Object.keys(P); const tos = ks.map(k => P[k].to);
    if (t === 0) { ok(ks.length === 8, '8 人都配到（沒收件資料的跳過）'); ok(D['xg/main'].phase === 'matched', 'phase=matched'); ok(!('matchWhy' in D['xg/main']), '活動資料沒有留下配對方式'); }
    if (!(P.u0.to === 'u5' && P.u5.to === 'u0' && P.u1.to === 'u2')) { ok(false, '指定配對沒套用 ' + t); break; }
    if (ks.some(k => P[k].to === k) || new Set(tos).size !== 8) { ok(false, '有人寄給自己或重複收 ' + t); break; }
    if (ks.some(k => P[P[k].to].from !== k)) { ok(false, 'from 對不上 ' + t); break; }
    if (ks.some(k => D['xgOut/' + k].ship.name !== 'a' || !D['xgIn/' + P[k].to])) { ok(false, 'xgOut/xgIn 錯 ' + t); break; }
    if (t === 29) ok(true, '30 次：指定配對都套用、沒人寄給自己、每人收一份、from 正確'); }
  // 剩下一人只能寄給自己 → 退回全隨機
  { const { P } = await run(3, { u0: 'u1', u1: 'u0' }); ok(Object.keys(P).every(k => P[k].to !== k) && Object.keys(P).length === 3, '不可行的指定 → 全部改隨機，仍正確'); }
  // 無效指定（自己、不存在、重複收件人）被忽略
  { const { P } = await run(5, { u0: 'u0', u1: 'zz', u2: 'u3', u4: 'u3' }); ok(P.u2.to === 'u3' && P.u4.to !== 'u3' && Object.keys(P).every(k => P[k].to !== k), '無效的指定被忽略'); }
  console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })();
