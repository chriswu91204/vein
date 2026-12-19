// 交換禮物：預覽配對 → 會員確認寄出（彈窗）→ 只配已確認的人
const path = require('path'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
// ---- 後端（假資料庫）----
function fakeDb(D) { const doc = p => ({ id: p.split('/').pop(), async get() { return { exists: p in D, data: () => D[p], id: p.split('/').pop() }; }, async set(v, o) { D[p] = o && o.merge ? { ...(D[p] || {}), ...v } : v; }, async update(v) { D[p] = { ...(D[p] || {}), ...v }; } });
  const list = c => Object.keys(D).filter(p => p.startsWith(c + '/') && p.split('/').length === 2).map(p => ({ id: p.split('/')[1], data: () => D[p], ref: doc(p) }));
  const col = c => ({ where(k, op, v) { return { async get() { const docs = list(c).filter(d => d.data()[k] === v); return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) }; }, limit() { return this; } }; }, async get() { const docs = list(c); return { docs, size: docs.length, forEach: f => docs.forEach(f) }; } });
  return { doc, collection: col, batch() { const ops = []; return { set(r, v) { ops.push([r, v]); }, async commit() { for (const [r, v] of ops) await r.set(v); } }; }, async runTransaction(fn) { return fn({ get: r => r.get(), update: (r, v) => r.update(v) }); } }; }
const ship = { name: 'a', phone: '1', k: 'store', place: 'p' };
(async () => {
  const D = { 'xg/main': { phase: 'reg', shipBy: 1, matchAt: 2 } }; for (let i = 0; i < 8; i++) D['xgE/u' + i] = { status: 'ok', name: 'g' + i, val: 100 * (i + 1), ship };
  D['xgFix/main'] = { pairs: { u0: 'u7' } }; const pushes = [];
  const X = require(path.join(__dirname, '../../push/xmas.js'))({ db: fakeDb(D), push: async (u, t) => pushes.push([u, t]), displayName: async u => u, logger: { warn() {}, info() {} }, onDocumentWritten: (a, f) => f, onSchedule: (a, f) => f });
  const cfgEv = (b, a) => X.xmasCfg({ data: { before: { data: () => b }, after: { data: () => a } } });
  D['xg/main'].draftNow = true; await cfgEv({ phase: 'reg' }, D['xg/main']);
  ok(D['xgDraft/main'] && Object.keys(D['xgDraft/main'].pairs).length === 8 && D['xgDraft/main'].pairs.u0 === 'u7', '預覽配對：8 組，套用指定 u0→u7');
  ok(!Object.keys(D).some(k => k.startsWith('xgOut/') || k.startsWith('xgPair/')), '預覽不會產生寄件資料（會員看不到）');
  ok(D['xg/main'].cfmOpen === true && D['xg/main'].phase === 'reg', '開啟確認、仍在登錄期');
  ok(pushes.filter(x => /確認/.test(x[1])).length === 8, '推播請 8 人確認');
  // 每 3 小時提醒沒確認的人
  D['xgE/u0'].cfm = true; pushes.length = 0; D['xg/main'].cfmAt = Date.now() - 3.1 * 3600e3; D['xg/main'].matchAt = Date.now() + 9e6;
  await X.xmasSweep(); ok(pushes.length === 7 && !pushes.some(x => x[0] === 'u0') && /還沒確認/.test(pushes[0][1]), '滿 3 小時：提醒 7 位沒確認的人（已確認的不吵）');
  pushes.length = 0; await X.xmasSweep(); ok(pushes.length === 0, '15 分鐘後再跑：不會重複提醒');
  D['xg/main'].cfmNudge = Date.now() - 3 * 3600e3; await X.xmasSweep(); ok(pushes.length === 7, '再過 3 小時：再提醒一次');
  // 最後 1 小時：每 10 分鐘，訊息說會取消報名
  D['xg/main'].matchAt = Date.now() + 50 * 60e3; D['xg/main'].cfmNudge = Date.now() - 11 * 60e3; pushes.length = 0; await X.xmasSweep();
  ok(pushes.length === 7 && /最後/.test(pushes[0][1]), '最後 1 小時：滿 10 分鐘就提醒 → ' + (pushes[0] || [])[1]);
  pushes.length = 0; D['xg/main'].cfmNudge = Date.now() - 5 * 60e3; await X.xmasSweep(); ok(pushes.length === 0, '最後 1 小時：未滿 10 分鐘不重複');
  D['xg/main'].matchAt = 2;
  // 確認：u0..u4 確認、u5 退出、u6 u7 沒回
  for (let i = 0; i <= 4; i++) D['xgE/u' + i].cfm = true; D['xgE/u5'].cfm = false;
  const dr = D['xgDraft/main'].pairs;
  D['xg/main'].matchNow = true; await cfgEv({ phase: 'reg', cfmOpen: true }, D['xg/main']);
  const P = {}; Object.keys(D).filter(k => k.startsWith('xgPair/')).forEach(k => P[k.slice(7)] = D[k]);
  ok(Object.keys(P).length === 5 && Object.keys(P).every(k => ['u0', 'u1', 'u2', 'u3', 'u4'].includes(k)), '正式配對：只配已確認的 5 人');
  ok(Object.values(P).every(x => ['u0', 'u1', 'u2', 'u3', 'u4'].includes(x.to)) && new Set(Object.values(P).map(x => x.to)).size === 5, '沒確認／退出的人不會收到禮物也不用寄');
  ok(Object.keys(P).every(k => P[k].to !== k), '沒人寄給自己');
  const kept = Object.entries(dr).filter(([a, b]) => D['xgE/' + a].cfm === true && D['xgE/' + b].cfm === true && a !== 'u0');
  ok(kept.every(([a, b]) => P[a].to === b), '預覽裡雙方都確認的組合保留（' + kept.length + ' 組）');
  ok(D['xg/main'].phase === 'matched' && D['xg/main'].cfmOpen === false && D['xg/main'].nOut === 3, '狀態：已配對、移出 3 人');
  ok(D['xgE/u6'].status === 'no' && D['xgE/u6'].cancel === true && D['xgE/u7'].status === 'no', '沒確認的 2 人：報名取消');
  ok(D['xgE/u5'].status === 'ok' && D['xgE/u5'].cfm === false && D['xgE/u0'].status === 'ok', '退出的、已確認的狀態不變');
  console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })();
