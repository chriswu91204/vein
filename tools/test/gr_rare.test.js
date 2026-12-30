// 抽籤袋（每種遊戲輪過一次才重複）＋內部規則：基本機率低於 3% 的獎品，同一場同一位得標者抽中過一次後，就不會再抽到低於 3% 的獎品（不公開）
const fs = require('fs'), path = require('path'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const src = fs.readFileSync(path.join(__dirname, '../../push/index.js'), 'utf8');
const blk = src.slice(src.indexOf('const GR_PRIZES'), src.indexOf('exports._gr'));
const adv = src.slice(src.indexOf('async function lvAdvance'), src.indexOf('const LV_GATHER'));
const G = new Function('require', blk + '; return { grRoll, grCfg, grIsRare };')(require);
const merge = (a, b) => { const o = { ...(a || {}) }; for (const [k, v] of Object.entries(b)) o[k] = v && typeof v === 'object' && !Array.isArray(v) && !v.__inc ? merge(o[k], v) : v; return o; };
function mkDb(D) { const doc = p => ({ path: p, collection: c => ({ doc: id => doc(p + '/' + c + '/' + id) }), async get() { return { exists: p in D, data: () => D[p] }; }, async update(v) { D[p] = { ...(D[p] || {}), ...v }; } });
  return { D, doc, collection: () => ({ where() { return this; }, async get() { return { docs: [] }; } }),
    async runTransaction(fn) { const ops = []; const out = await fn({ get: r => r.get(), update: (r, v) => ops.push(['u', r, v]), set: (r, v, o) => ops.push([o && o.merge ? 'm' : 's', r, v]) }); for (const [t, r, v] of ops) { if (t === 'm') { D[r.path] = merge(D[r.path], v); continue; } const o = t === 's' ? {} : { ...(D[r.path] || {}) }; for (const [k, x] of Object.entries(v)) o[k] = x && x.__inc ? (+o[k] || 0) + x.__inc : x; D[r.path] = o; } return out; } }; }
const admin = { firestore: { FieldValue: { increment: n => ({ __inc: n }) } } };
const mkAdv = db => new Function('db', 'admin', 'lvArrange', 'lvLots', 'push', 'logger', 'require', 'LV_GAP', blk + '\n' + adv + '; return lvAdvance;')(db, admin, async () => {}, async () => [], async () => {}, { warn() {} }, require, 5000);
const PR = [{ t: 'AirPods', ic: 'box' }, { t: '花牌', ic: 'box' }, { t: '紅皇后', ic: 'rq' }, { t: '花燭小苗', ic: 'sd' }, { t: '科培基', ic: 'box' }], W = [60, 90, 250, 1650, 7950];
const c = G.grCfg({ gr: { prizes: PR } }, { p: 1000, w: W }); ok([...c.rare].sort().join() === '0,1,2', '低於 3% 的是 AirPods、花牌、紅皇后（花燭小苗 16.5% 不算）');
(async () => {
  for (const mode of ['slot', 'wheel', 'rain', 'plinko']) {
    const D = { 'lives/E1/gsec/cfg': { p: 1000, w: W } }; let rareN = 0, n = 0, other = 0;
    for (let i = 0; i < 300; i++) { const now = Date.now(), uid = i % 3 === 2 ? 'U3' : 'U2';
      D['lives/E1'] = { phase: 'on', startAt: 1, ordered: true, gr: { on: true, by: 'S1', mode, prizes: PR }, cur: { lid: 'L' + i, pid: 'P', shop: 'S1', i, top: { uid, amt: 1 }, n: 1, endsAt: now - 10 } }; D['lives/E1/lots/L' + i] = { status: 'live' };
      await mkAdv(mkDb(D))('E1'); const gft = D['lives/E1/lots/L' + i].gift; if (!gft) continue; if (uid === 'U2') { n++; if (c.rare.has(gft.i)) rareN++; } else if (c.rare.has(gft.i)) other++; }
    // 強制讓 U2 先中一次稀有獎品
    ok(rareN <= 1, mode + '：U2 玩 ' + n + ' 次，抽中稀有獎品 ' + rareN + ' 次（最多 1 次）' + (D['lives/E1/gsec/rare']?.u?.U2 ? '，已記錄' : ''));
  }
  // 中過稀有的人：之後 2000 次都不會再中；沒中過的人照常
  let bad = 0, otherRare = 0; for (let i = 0; i < 2000; i++) { const r = G.grRoll({ gr: { on: true, mode: 'slot', prizes: PR } }, { p: 1000, w: W }, true); if (c.rare.has(r.pub.i)) bad++; const r2 = G.grRoll({ gr: { on: true, mode: 'slot', prizes: PR } }, { p: 1000, w: W }, false); if (c.rare.has(r2.pub.i)) otherRare++; }
  ok(bad === 0, '中過稀有獎品的人：之後 2000 次都抽不到低於 3% 的獎品'); ok(otherRare > 0, '沒中過的人照常有機會（2000 次中了 ' + otherRare + ' 次）');
  // 會爆的遊戲：中過的人最多只能走到「非稀有」的關卡
  let maxL = 0; for (let i = 0; i < 2000; i++) { const r = G.grRoll({ gr: { on: true, mode: 'pump', prizes: PR } }, { p: 1000, w: W, lm: 1.5 }, true); maxL = Math.max(maxL, r.sec.L); }
  ok(maxL === 2, '會爆的遊戲：中過的人最多只能過到第 2 關（科培基、花燭小苗），稀有關卡一定會爆');
  let fishBad = 0; for (let i = 0; i < 1000; i++) { const r = G.grRoll({ gr: { on: true, mode: 'fish', prizes: PR } }, { p: 1000, w: W }, true); if (r.sec.rods.some(x => c.rare.has(x.i))) fishBad++; } ok(fishBad === 0, '釣魚：中過的人三支竿都不會有稀有獎品');
  // 抽籤袋：8 種遊戲，16 件得標 → 每種剛好 2 次
  { const D = { 'lives/E1/gsec/cfg': { p: 1000, w: W, gw: { rain: 10, slot: 10, wheel: 10, plinko: 10, fish: 10, cross: 10, mines: 10, pump: 10 } } }, by = {};
    for (let i = 0; i < 16; i++) { const now = Date.now(); D['lives/E1'] = { phase: 'on', startAt: 1, ordered: true, gr: { on: true, by: 'S1', games: ['rain', 'slot', 'wheel', 'plinko', 'fish', 'cross', 'mines', 'pump'], prizes: PR }, cur: { lid: 'L' + i, pid: 'P', shop: 'S1', i, top: { uid: 'U' + i, amt: 1 }, n: 1, endsAt: now - 10 } }; D['lives/E1/lots/L' + i] = { status: 'live' };
      await mkAdv(mkDb(D))('E1'); const m = D['lives/E1'].cur.gift.mode; by[m] = (by[m] || 0) + 1; }
    ok(Object.keys(by).length === 8 && Object.values(by).every(n => n === 2), '抽籤袋：16 件得標，8 種遊戲每種剛好出現 2 次 ' + JSON.stringify(by)); }
  // 前台看不到這條規則
  const html = fs.readFileSync(path.join(__dirname, '../../public/index.html'), 'utf8'); ok(!/3%|百分之三/.test(html.slice(html.indexOf('const GR_HOW'), html.indexOf('function grPlayIc'))), '玩法說明裡沒有寫這條規則');
  console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
