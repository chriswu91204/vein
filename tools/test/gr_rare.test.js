// 遊戲隨機（機率一樣）＋內部規則：基本機率低於 3% 的獎品，同一場同一位得標者抽中過一次後，就不會再抽到低於 3% 的獎品（不公開）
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
  // 遊戲：每次獨立隨機，8 種機率一樣
  { const c8 = { games: ['rain', 'slot', 'wheel', 'plinko', 'fish', 'cross', 'mines', 'pump'] }, by = {}, N = 80000;
    for (let i = 0; i < N; i++) { const r = G.grRoll({ gr: { on: true, games: c8.games, prizes: PR } }, { p: 1000, w: W, gw: Object.fromEntries(c8.games.map(m => [m, 10])) }, false); by[r.pub.mode] = (by[r.pub.mode] || 0) + 1; }
    ok(Object.values(by).every(n => Math.abs(n / N - 1 / 8) < .006), '8 種遊戲每次隨機、機率都是 12.5%：' + c8.games.map(m => m + ' ' + (by[m] / N * 100).toFixed(1) + '%').join('、')); }
  // 關卡順序照獎品價值（花牌放最後一關）：每種收手策略的期望成本都 ≤ 200
  { const COST = [4490, 13000, 1000, 100, 5]; const cf = { p: 1000, w: W, lm: 1.5, ord: [4, 3, 2, 0, 1] }; const cc = G.grCfg({ gr: { prizes: PR } }, cf);
    ok(cc.lv.map(x => x.t).join('>') === '科培基>花燭小苗>紅皇后>AirPods>花牌', '關卡順序：' + cc.lv.map(x => x.t).join(' > '));
    const N = 200000, cnt = Array(6).fill(0); for (let i = 0; i < N; i++) { const r = G.grRoll({ gr: { on: true, mode: 'pump', prizes: PR } }, cf, false); cnt[r.sec.L]++; }
    const ge = k => cnt.slice(k).reduce((a, b) => a + b, 0) / N, worst = Math.max(...[1, 2, 3, 4, 5].map(k => ge(k) * COST[cc.lv[k - 1].i]));
    ok(worst <= 200, '會爆的遊戲：不管在第幾關收手，一局期望成本最多 ' + worst.toFixed(0) + ' 元（≤200）');
    const safe = W.reduce((a, w, i) => a + w / 10000 * COST[i], 0); ok(safe <= 200, '一定有獎的遊戲：一局期望成本 ' + safe.toFixed(0) + ' 元（≤200）');
    ok(Math.abs(ge(5) - .0135) < .0012 && Math.abs((cnt[4] / N) - .009) < .001, '機率沒變：花牌 1.35%、AirPods 0.9%（＝一定有獎遊戲的 1.5 倍）'); }
  // 前台看不到這條規則
  const html = fs.readFileSync(path.join(__dirname, '../../public/index.html'), 'utf8'); ok(!/3%|百分之三/.test(html.slice(html.indexOf('const GR_HOW'), html.indexOf('function grPlayIc'))), '玩法說明裡沒有寫這條規則');
  console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
