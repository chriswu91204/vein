// 禮物雨（伺服器）：中獎率約 1/10、獎品比例 10/70/20、只有指定賣場的拍品、關掉就不會中
const fs = require('fs'), path = require('path'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const src = fs.readFileSync(path.join(__dirname, '../../push/index.js'), 'utf8');
const blk = src.slice(src.indexOf('const GR_HIT'), src.indexOf('exports._gr'));
const { grRoll, GR_PRIZES, grOn } = new Function('require', blk + '; return { grRoll, GR_PRIZES, grOn };')(require);
const N = 200000; let hit = 0; const by = { pup: 0, sd: 0, rq: 0 };
for (let i = 0; i < N; i++) { const g = grRoll(); if (g) { hit++; by[g.k]++; if (!g.t || !g.d) { ok(false, '獎品缺名稱'); break; } } }
const r = hit / N; ok(Math.abs(r - 0.1) < 0.004, `中獎率 ${(r * 100).toFixed(2)}%（目標 10%）`);
const pp = k => by[k] / hit; ok(Math.abs(pp('pup') - .1) < .012, `母本側芽 ${(pp('pup') * 100).toFixed(1)}%（目標 10%）`);
ok(Math.abs(pp('sd') - .7) < .015, `實生小苗 ${(pp('sd') * 100).toFixed(1)}%（目標 70%）`); ok(Math.abs(pp('rq') - .2) < .012, `紅皇后 F2 ${(pp('rq') * 100).toFixed(1)}%（目標 20%）`);
ok(GR_PRIZES.reduce((n, x) => n + x[1], 0) === 100, '權重加總 100');
ok(grOn({ gr: { on: true, by: 'S1' } }, 'S1') && !grOn({ gr: { on: true, by: 'S1' } }, 'S2'), '只有指定賣場的拍品有機會');
ok(grOn({ gr: { on: true, by: '' } }, 'S2'), '沒指定賣場：全部拍品都有機會');
ok(!grOn({ gr: { on: false, by: 'S1' } }, 'S1') && !grOn({}, 'S1') && !grOn(null, 'S1'), '模式關掉或沒設定：不會中');
// 前端不能出現機率
const html = fs.readFileSync(path.join(__dirname, '../../public/index.html'), 'utf8');
ok(!/GR_HIT|GR_OF|1\/10|10%|70%|20%/.test(html.slice(html.indexOf('/* ---- 禮物雨'), html.indexOf('// 拍賣會畫面以伺服器為準'))), '網站程式裡沒有機率數字（只在伺服器）');
// 結標流程（真的跑 lvAdvance 的結標那段，用假資料庫）
const adv = src.slice(src.indexOf('async function lvAdvance'), src.indexOf('const LV_GATHER'));
function mkDb(D) { const doc = p => ({ path: p, collection: c => ({ doc: id => doc(p + '/' + c + '/' + id) }), async get() { return { exists: p in D, data: () => D[p] }; }, async update(v) { D[p] = { ...(D[p] || {}), ...v }; } });
  return { D, doc, collection: c => ({ where() { return this; }, async get() { return { docs: [] }; } }), async runTransaction(fn) { const ops = []; await fn({ get: r => r.get(), update: (r, v) => ops.push([r, v]) }); for (const [r, v] of ops) { const o = { ...(D[r.path] || {}) }; for (const [k, x] of Object.entries(v)) o[k] = x && x.__inc ? (o[k] || 0) + x.__inc : x; D[r.path] = o; } } }; }
const run = async (gr, shop, rollSeq) => { const now = Date.now(); const D = { 'lives/E1': { phase: 'on', startAt: 1, ordered: true, gr, cur: { lid: 'L1', pid: 'P1', shop, i: 0, top: { uid: 'U2', amt: 900 }, n: 3, endsAt: now - 10 } }, 'lives/E1/lots/L1': { status: 'live' } };
  const db = mkDb(D), pushes = []; let k = 0; const fakeCrypto = { randomInt: () => rollSeq[k++ % rollSeq.length] };
  const f = new Function('db', 'admin', 'lvArrange', 'lvLots', 'push', 'logger', 'require', 'GR_EXTRA', 'LV_GAP', 'grOn', 'grRoll', adv + '; return lvAdvance;')(db, { firestore: { FieldValue: { increment: n => ({ __inc: n }) } } }, async () => {}, async () => [], async (u, t) => pushes.push([u, t]), { warn() {} }, m => m === 'crypto' ? fakeCrypto : require(m), 7000, 5000, grOn,
    new Function('require', blk.replace('const GR_HIT', 'var GR_HIT') + '; return grRoll;')(m => m === 'crypto' ? fakeCrypto : require(m)));
  await f('E1'); return { D, pushes, now }; };
(async () => {
  let x = await run({ on: true, by: 'S1' }, 'S1', [5, 85]); // 中獎、紅皇后
  ok(x.D['lives/E1/lots/L1'].gift?.k === 'rq' && x.D['lives/E1'].cur.gift?.k === 'rq', '中獎：拍品與畫面都記下獎品（紅皇后 F2）');
  ok(x.D['lives/E1'].cur.gapUntil - x.D['lives/E1'].cur.endsAt >= 12000, '中獎：成交畫面多停 7 秒播動畫');
  ok(x.pushes.some(p => p[0] === 'U2' && /禮物砸到/.test(p[1])), '中獎：推播給得標者');
  x = await run({ on: true, by: 'S1' }, 'S1', [500]); ok(!x.D['lives/E1/lots/L1'].gift && x.D['lives/E1/lots/L1'].status === 'sold', '沒中：照常成交、沒有禮物');
  ok(x.D['lives/E1'].cur.gapUntil - x.D['lives/E1'].cur.endsAt < 12000, '沒中：成交畫面不會多停');
  x = await run({ on: true, by: 'S1' }, 'S9', [0, 0]); ok(!x.D['lives/E1/lots/L1'].gift, '別的賣場的拍品：不會中');
  x = await run({ on: false }, 'S1', [0, 0]); ok(!x.D['lives/E1/lots/L1'].gift, '模式關掉：不會中');
  // 結束後成立訂單：禮物一起進訂單
  { const fin = src.slice(src.indexOf('async function lvFinalize'), src.indexOf('exports.liveDone'));
    const D = { 'lives/E1': { title: '聖誕場' }, 'lives/E1/lots/L1': { pid: 'P1', shop: 'S1', status: 'sold', winner: 'U2', final: 900, gift: { k: 'rq', t: '紅皇后 F2', d: 'Anthurium Red Queen F2' } }, 'lives/E1/lots/L2': { pid: 'P2', shop: 'S1', status: 'sold', winner: 'U2', final: 500 }, 'lives/E1/lots/L3': { pid: 'P3', shop: 'S1', status: 'sold', winner: 'U3', final: 700 } };
    const doc = p => ({ path: p, async get() { return { exists: p in D, data: () => D[p] }; }, async set(v, o) { D[p] = o && o.merge ? { ...(D[p] || {}), ...v } : v; }, async update(v) { D[p] = { ...(D[p] || {}), ...v }; } });
    const db = { doc, collection: c => ({ where: (k, op, v) => ({ async get() { return { docs: Object.keys(D).filter(x => x.startsWith(c + '/') && x.split('/').length === c.split('/').length + 1 && D[x][k] === v).map(x => ({ id: x.split('/').pop(), data: () => D[x] })) }; } }) }) };
    const f = new Function('db', 'twNum', 'push', 'logger', fin + '; return lvFinalize;')(db, v => +v || 0, async () => {}, { error() {} });
    await f('E1'); const o2 = Object.entries(D).find(([k, v]) => k.startsWith('shops/S1/orders/') && v.buyer === 'U2'), o3 = Object.entries(D).find(([k, v]) => k.startsWith('shops/S1/orders/') && v.buyer === 'U3');
    ok(o2 && o2[1].gifts?.length === 1 && o2[1].gifts[0].k === 'rq' && o2[1].items.length === 2 && o2[1].total === 1400, '訂單：得標 2 件＋禮物 1 份，金額不含禮物（' + (o2 && o2[1].total) + '）');
    ok(o2 && /聖誕禮物 紅皇后 F2/.test(o2[1].note), '訂單備註寫上禮物：' + (o2 && o2[1].note));
    ok(o3 && !o3[1].gifts, '沒中的人訂單沒有禮物'); }
  console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })();
