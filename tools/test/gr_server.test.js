// 得標彩蛋（伺服器）：機率與比重可設定、四種模式、釣魚選竿／時間到自動選、舊活動照舊、前台看不到機率
const fs = require('fs'), path = require('path'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const src = fs.readFileSync(path.join(__dirname, '../../push/index.js'), 'utf8');
const blk = src.slice(src.indexOf('const GR_PRIZES'), src.indexOf('exports._gr'));
const mk = req => new Function('require', blk + '; return { grRoll, grCfg, grPick, grOn, grLot, GR_PRIZES, GR_EXTRA, GR_FISH_MS, GR_REVEAL };')(req);
const G = mk(require);
// 1. 舊活動（沒有設定）＝原本的 1/10、10/70/20
let N = 200000, hit = 0; const by = {};
for (let i = 0; i < N; i++) { const r = G.grRoll({ gr: { on: true } }, null); if (r) { hit++; by[r.pub.k] = (by[r.pub.k] || 0) + 1; } }
ok(Math.abs(hit / N - .1) < .004, '舊活動預設觸發率 ' + (hit / N * 100).toFixed(2) + '%（10%）');
ok(Math.abs(by.pup / hit - .1) < .012 && Math.abs(by.sd / hit - .7) < .015 && Math.abs(by.rq / hit - .2) < .012, '舊活動獎品比例 ' + ['pup', 'sd', 'rq'].map(k => (by[k] / hit * 100).toFixed(1)).join('/'));
// 2. 自訂機率與比重
const ev = { gr: { on: true, mode: 'rain', prizes: [{ t: '盆器', ic: 'pot' }, { t: '介質', ic: 'mix' }, { t: '紅皇后', ic: 'rq' }] } };
N = 100000; hit = 0; const b2 = {};
for (let i = 0; i < N; i++) { const r = G.grRoll(ev, { p: 250, w: [5, 3, 2] }); if (r) { hit++; b2[r.pub.t] = (b2[r.pub.t] || 0) + 1; } }
ok(Math.abs(hit / N - .25) < .006, '自訂觸發率 25% → ' + (hit / N * 100).toFixed(2) + '%');
ok(Math.abs(b2['盆器'] / hit - .5) < .015 && Math.abs(b2['介質'] / hit - .3) < .015 && Math.abs(b2['紅皇后'] / hit - .2) < .015, '自訂比重 5/3/2 → ' + ['盆器', '介質', '紅皇后'].map(k => (b2[k] / hit * 100).toFixed(1)).join('/'));
let all = true; for (let i = 0; i < 2000; i++) if (!G.grRoll(ev, { p: 1000, w: [1, 1, 1] })) all = false; ok(all, '機率 100%：每件都觸發');
let none = true; for (let i = 0; i < 5000; i++) if (G.grRoll(ev, { p: 0, w: [1, 1, 1] })) none = false; ok(none, '機率 0：不會觸發');
let only = true; for (let i = 0; i < 3000; i++) { const r = G.grRoll(ev, { p: 1000, w: [0, 0, 7] }); if (r.pub.t !== '紅皇后') only = false; } ok(only, '比重 0 的獎品不會出現');
const c1 = G.grCfg({ gr: { prizes: [{ t: 'a', ic: 'evil<script>' }, { t: '' }, { t: 'b', ic: 'rq' }] } }, { p: 99999, w: [3, 9, 4] });
ok(c1.p === 1000 && c1.P.length === 2 && c1.P[0].ic === 'box' && c1.P[1].w === 4, '設定亂填會被修正（機率上限、空名稱、不認識的圖示）');
// 3. 各模式
const r1 = G.grRoll({ gr: { mode: 'slot', prizes: ev.gr.prizes } }, { p: 1000, w: [1, 1, 1] }); ok(r1.pub.mode === 'slot' && r1.pub.t && r1.pub.i != null && !r1.sec, '拉霸：直接決定獎品（含第幾格）');
const r2 = G.grRoll({ gr: { mode: 'wheel', prizes: ev.gr.prizes } }, { p: 1000, w: [1, 1, 1] }); ok(r2.pub.mode === 'wheel' && r2.pub.t, '轉盤：直接決定獎品');
const r3 = G.grRoll({ gr: { mode: 'fish', prizes: ev.gr.prizes } }, { p: 1000, w: [1, 1, 1] });
ok(r3.pub.mode === 'fish' && r3.pub.pick === null && !r3.pub.t && r3.sec.rods.length === 3 && r3.sec.rods.every(x => x.t), '釣魚：三支竿的結果先決定好，但只放伺服器（畫面看不到）');
ok(r3.pub.pickBy - Date.now() > 20000, '釣魚：有 25 秒可以選');
// 4. 結標流程＋選竿（假資料庫）
const adv = src.slice(src.indexOf('async function lvAdvance'), src.indexOf('const LV_GATHER'));
const pickSrc = src.slice(src.indexOf('exports.livePick'), src.indexOf('// 闖關型：前進／收手'));
function mkDb(D) { const doc = p => ({ path: p, collection: c => ({ doc: id => doc(p + '/' + c + '/' + id) }), async get() { return { exists: p in D, data: () => D[p] }; }, async update(v) { D[p] = { ...(D[p] || {}), ...v }; } });
  return { D, doc, collection: c => ({ where() { return this; }, async get() { return { docs: [] }; } }), async runTransaction(fn) { const ops = []; const out = await fn({ get: r => r.get(), update: (r, v) => ops.push(['u', r, v]), set: (r, v) => ops.push(['s', r, v]) }); for (const [t, r, v] of ops) { const o = t === 's' ? {} : { ...(D[r.path] || {}) }; for (const [k, x] of Object.entries(v)) o[k] = x && x.__inc ? (+o[k] || 0) + x.__inc : x; D[r.path] = o; } return out; } }; }
const admin = { firestore: { FieldValue: { increment: n => ({ __inc: n }) } } };
const mkAdv = (db, pushes, req) => new Function('db', 'admin', 'lvArrange', 'lvLots', 'push', 'logger', 'require', 'LV_GAP', blk + '\n' + adv + '; return lvAdvance;')(db, admin, async () => {}, async () => [], async (u, t, b) => pushes.push([u, t, b]), { warn() {} }, req, 5000);
const base = (gr, now) => ({ 'lives/E1': { phase: 'on', startAt: 1, ordered: true, gr, cur: { lid: 'L1', pid: 'P1', shop: 'S1', i: 0, top: { uid: 'U2', amt: 900 }, n: 3, endsAt: now - 10 } }, 'lives/E1/lots/L1': { status: 'live' } });
(async () => {
  const FG = { on: true, by: 'S1', mode: 'fish', prizes: ev.gr.prizes };
  let now = Date.now(), D = { ...base(FG, now), 'lives/E1/gsec/cfg': { p: 1000, w: [1, 1, 1] } }, db = mkDb(D), pushes = [];
  await mkAdv(db, pushes, require)('E1');
  const cur = D['lives/E1'].cur; ok(cur.gift?.mode === 'fish' && cur.gift.pick === null && D['lives/E1/gsec/L1']?.rods?.length === 3, '結標觸發釣魚：畫面顯示「選竿中」，三支竿結果存在 gsec');
  ok(!D['lives/E1/lots/L1'].gift, '還沒選竿：拍品還沒記獎品');
  ok(cur.gapUntil - now >= 25000, '成交畫面停到選竿時間結束');
  ok(pushes.some(p => p[0] === 'U2' && /魚餌/.test(p[1])), '推播得標者「你獲得了魚餌！」');
  // 選竿
  const handler = new Function('exports', 'onDocumentCreated', 'HOT', 'db', 'logger', 'require', blk + '\n' + pickSrc + '; return exports.livePick;')({}, (o, f) => f, {}, db, { warn() {} }, require);
  const call = async b => { const R = { v: null }; await handler({ data: { data: () => b, ref: { update: async v => { R.v = v; } } } }); return R.v; };
  let r = await call({ uid: 'U9', eid: 'E1', lid: 'L1', rod: 1 }); ok(r.res === 'notyou', '別人不能幫得標者選竿');
  ok(cur.gift.go - cur.gift.at === 11000 && cur.gift.pickBy - cur.gift.go === 25000, '開場（觸發→輪盤→教學）11 秒，選竿 25 秒從開場結束才開始算');
  r = await call({ uid: 'U2', eid: 'E1', lid: 'L1', rod: 1 }); ok(r.res === 'early', '開場還沒結束不能先選竿');
  D['lives/E1'].cur.gift.go = Date.now() - 1;
  r = await call({ uid: 'U2', eid: 'E1', lid: 'L1', rod: 7 }); ok(r.res === 'bad', '不存在的第 8 支竿：拒絕');
  r = await call({ uid: 'U2', eid: 'E1', lid: 'L1', rod: 1 }); const rods = D['lives/E1/gsec/L1'].rods;
  ok(r.res === 'ok' && D['lives/E1'].cur.gift.pick === 1 && D['lives/E1'].cur.gift.t === rods[1].t, '得標者選第 2 支 → 拿到第 2 支竿事先決定好的獎品：' + rods[1].t);
  ok(Math.abs(D['lives/E1'].cur.gapUntil - Date.now() - 16000) < 1500, '選好竿：收線＋揭曉約 16 秒就換下一件（不再等原本選竿的時間）');
  ok(D['lives/E1/lots/L1'].gift?.t === rods[1].t, '拍品記下獎品（之後會進訂單）');
  ok(JSON.stringify(D['lives/E1'].cur.gift.all.map(x => x.t)) === JSON.stringify(rods.map(x => x.t)), '選完才公開其他兩支竿的結果');
  r = await call({ uid: 'U2', eid: 'E1', lid: 'L1', rod: 0 }); ok(r.res === 'picked' && D['lives/E1'].cur.gift.pick === 1, '已經選過不能改');
  // 沒選 → 時間到自動選
  now = Date.now(); D = { ...base(FG, now), 'lives/E1/gsec/cfg': { p: 1000, w: [1, 1, 1] } }; db = mkDb(D); await mkAdv(db, [], require)('E1');
  D['lives/E1'].cur.gapUntil = Date.now() - 1; await mkAdv(db, [], require)('E1');
  const g2 = D['lives/E1'].cur.gift; ok(g2.pick != null && g2.auto && g2.t && D['lives/E1/lots/L1'].gift?.t === g2.t && D['lives/E1'].cur.gapUntil > Date.now(), '沒選：時間到系統隨機選一支，並多停幾秒公布');
  // 拉霸：直接記獎品
  now = Date.now(); D = { ...base({ on: true, by: 'S1', mode: 'slot', prizes: ev.gr.prizes }, now), 'lives/E1/gsec/cfg': { p: 1000, w: [0, 0, 1] } }; db = mkDb(D); pushes = []; await mkAdv(db, pushes, require)('E1');
  ok(D['lives/E1/lots/L1'].gift?.t === '紅皇后' && D['lives/E1/lots/L1'].gift.mode === 'slot' && D['lives/E1'].cur.gift.mode === 'slot', '拉霸：結標就決定好獎品（比重設定生效）');
  ok(pushes.some(p => /拉霸/.test(p[1])), '推播「你觸發了拉霸機！」');
  // 機率 0／別家拍品／關掉
  now = Date.now(); D = { ...base({ on: true, by: 'S1', mode: 'wheel', prizes: ev.gr.prizes }, now), 'lives/E1/gsec/cfg': { p: 0, w: [1, 1, 1] } }; db = mkDb(D); await mkAdv(db, [], require)('E1'); ok(!D['lives/E1'].cur.gift, '機率設 0：不會觸發');
  now = Date.now(); D = { ...base({ on: true, by: 'S9', mode: 'wheel', prizes: ev.gr.prizes }, now), 'lives/E1/gsec/cfg': { p: 1000, w: [1, 1, 1] } }; db = mkDb(D); await mkAdv(db, [], require)('E1'); ok(!D['lives/E1'].cur.gift, '別家的拍品：不會觸發');
  // 舊活動（沒有 gsec 設定）照常
  now = Date.now(); D = base({ on: true, by: 'S1' }, now); db = mkDb(D); await mkAdv(db, [], m => m === 'crypto' ? { randomInt: n => n === 1000 ? 5 : 85 } : require(m))('E1');
  ok(D['lives/E1/lots/L1'].gift?.k === 'rq' && D['lives/E1'].cur.gift.mode === 'rain', '舊的聖誕場（沒有新設定）：照原本禮物雨規則');
  // 前台程式碼沒有機率／比重
  const html = fs.readFileSync(path.join(__dirname, '../../public/index.html'), 'utf8'); const cb = html.slice(html.indexOf('// ===== 得標彩蛋：禮物雨'), html.indexOf('// 拍賣會畫面以伺服器為準'));
  ok(cb.length > 1000 && !/\b(10|70|20)%|1\/10|randomInt|Math\.random\(\)\s*</.test(cb.replace(/style:`[^`]*`/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '')), '前台遊戲程式裡沒有機率數字');
  console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
