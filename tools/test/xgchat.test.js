// 交換禮物：聊天室（伺服器）＋配對後改收件資料同步給寄件人
const path = require('path'), Module = require('module'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const ol = Module._load; Module._load = function (r, ...a) { if (r === 'firebase-admin') return { firestore: { FieldValue: { increment: n => ({ __inc: n }) } } }; return ol.call(this, r, ...a); };
function fakeDb(D) { let seq = 0;
  const doc = p => ({ id: p.split('/').pop(), path: p, async get() { return { exists: p in D, data: () => D[p], id: p.split('/').pop() }; },
    async set(v, o) { const base = o && o.merge ? { ...(D[p] || {}) } : {}; for (const [k, x] of Object.entries(v)) base[k] = x && x.__inc ? (+(D[p] || {})[k] || 0) + x.__inc : x; D[p] = base; },
    async update(v) { if (!(p in D)) throw new Error('not-found ' + p); D[p] = { ...D[p], ...v }; } });
  const depth = c => c.split('/').length + 1;
  const list = c => Object.keys(D).filter(p => p.startsWith(c + '/') && p.split('/').length === depth(c)).map(p => ({ id: p.split('/').pop(), data: () => D[p], ref: doc(p) }));
  const col = c => ({ where(k, op, v) { return { async get() { const docs = list(c).filter(d => d.data()[k] === v); return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) }; }, limit() { return this; } }; },
    async get() { const docs = list(c); return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) }; }, async add(v) { const r = doc(c + '/m' + (++seq)); await r.set(v); return r; } });
  return { doc, collection: col, batch() { const ops = []; return { set(r, v, o) { ops.push(() => r.set(v, o)); }, update(r, v) { ops.push(() => r.update(v)); }, async commit() { for (const f of ops) await f(); } }; }, async runTransaction(fn) { return fn({ get: r => r.get(), update: (r, v) => r.update(v) }); } }; }
const ship = n => ({ name: n, phone: '0912', k: 'store', place: '7-11 ' + n });
(async () => {
  const D = { 'xg/main': { phase: 'reg', shipBy: Date.now() + 3 * 864e5, matchAt: 2 } }; for (let i = 0; i < 6; i++) D['xgE/u' + i] = { status: 'ok', name: 'g' + i, val: 1000, ship: ship('n' + i) };
  const pushes = []; const X = require(path.join(__dirname, '../../push/xmas.js'))({ db: fakeDb(D), push: async (u, t, b) => pushes.push([u, t, b]), displayName: async u => 'N' + u, logger: { warn(...a) { console.log('WARN', ...a); }, info() {} }, onDocumentWritten: (p, f) => f, onSchedule: (o, f) => f });
  const ev = (b, a, params) => ({ data: { before: { data: () => b }, after: { data: () => a } }, params });
  // 1. 新配對：一配就有聊天室
  D['xg/main'].matchNow = true; await X.xmasCfg(ev({ phase: 'reg' }, D['xg/main']));
  const P = Object.keys(D).filter(k => k.startsWith('xgPair/')).map(k => ({ s: k.slice(7), ...D[k] }));
  ok(P.length === 6 && P.every(p => /^[0-9a-f]{24}$/.test(p.chat)), '配對時每組都有聊天室代號');
  ok(P.every(p => D['xgOut/' + p.s].chat === p.chat && D['xgIn/' + p.to].chat === p.chat), '寄件人（xgOut）與收件人（xgIn）拿到同一個聊天室');
  ok(P.every(p => D['xgChatMeta/' + p.chat].s === p.s && D['xgChatMeta/' + p.chat].r === p.to), '誰是誰只記在伺服器（xgChatMeta）');
  ok(new Set(P.map(p => p.chat)).size === 6, '每組聊天室都不同');
  // 2. 已經配對的舊資料：補開聊天室＋請大家重新確認收件資料（只做一次）
  const D2 = { 'xg/main': { phase: 'matched', shipBy: Date.now() + 3 * 864e5 } };
  ['a', 'b', 'c'].forEach((u, i, A) => { const t = A[(i + 1) % 3]; D2['xgPair/' + u] = { to: t, from: A[(i + 2) % 3] }; D2['xgOut/' + u] = { ship: ship(t), gift: 'g' }; D2['xgIn/' + t] = { at: 1 }; D2['xgE/' + u] = { status: 'ok', ship: ship(u) }; });
  D2['xgIn/c'].rcvAt = 5; const pu2 = [];
  const X2 = require(path.join(__dirname, '../../push/xmas.js'))({ db: fakeDb(D2), push: async (u, t) => pu2.push([u, t]), displayName: async u => u, logger: { warn(...a) { console.log('WARN', ...a); }, info() {} }, onDocumentWritten: (p, f) => f, onSchedule: (o, f) => f });
  await X2.xmasSweep();
  ok(['a', 'b', 'c'].every(u => D2['xgOut/' + u].chat && D2['xgOut/' + u].chat === D2['xgIn/' + D2['xgPair/' + u].to].chat), '舊配對補開聊天室：3 組');
  ok(D2['xg/main'].chatInit > 0 && D2['xg/main'].shipCk > 0, '開啟「重新確認收件資料」');
  ok(pu2.filter(x => /確認一次收件資料/.test(x[1])).map(x => x[0]).sort().join() === 'a,b', '推播請還沒收到禮物的人確認（已收件的不吵）');
  const c1 = D2['xgOut/a'].chat; pu2.length = 0; await X2.xmasSweep(); ok(D2['xgOut/a'].chat === c1 && !pu2.some(x => /確認一次/.test(x[1])), '再跑一次：不重開、不重複推播');
  // 3. 聊天：寄件人傳 → 通知收件人（不透露是誰）
  const p0 = P[0], tid = p0.chat; pushes.length = 0;
  const m1 = { by: 's', text: '我明天寄出喔', at: Date.now() }; D['xgChat/' + tid + '/m/x1'] = m1;
  await X.xmasChat(ev(undefined, m1, { tid, mid: 'x1' }));
  ok(pushes.length === 1 && pushes[0][0] === p0.to && /神秘對象/.test(pushes[0][1]) && pushes[0][2] === '我明天寄出喔', '寄件人傳訊息 → 通知收件人：' + pushes[0]?.[1]);
  ok(!JSON.stringify(pushes).includes('N' + p0.s), '通知裡沒有寄件人名字');
  ok(D['xgChat/' + tid].lastBy === 's' && D['xgChat/' + tid].n === 1, '聊天室記錄最後一則（未讀紅點用）');
  pushes.length = 0; const m2 = { by: 'r', text: '好，謝謝！', at: Date.now() };
  await X.xmasChat(ev(undefined, m2, { tid, mid: 'x2' })); ok(pushes.length === 1 && pushes[0][0] === p0.s, '收件人回 → 通知寄件人');
  pushes.length = 0; await X.xmasChat(ev(m2, { ...m2, text: 'x' }, { tid, mid: 'x2' })); await X.xmasChat(ev(undefined, { by: 'sys', text: 's', at: 1 }, { tid, mid: 'x3' }));
  ok(pushes.length === 0, '修改／系統訊息不會推播');
  pushes.length = 0; await X.xmasChat(ev(undefined, m1, { tid: 'nope', mid: 'z' })); ok(pushes.length === 0, '不存在的聊天室：不處理');
  // 4. 收件人改收件資料 → 寄件人那邊同步＋通知＋聊天室系統訊息
  const r = p0.to, before = D['xgE/' + r]; const after = { ...before, ship: ship('改好的名字'), upd: Date.now(), shipCk: 9 }; D['xgE/' + r] = after; pushes.length = 0;
  await X.xmasEntry(ev(before, after, { uid: r }));
  ok(D['xgOut/' + p0.s].ship.name === '改好的名字' && D['xgOut/' + p0.s].shipUpd > 0, '寄件人看到的收件資料已更新');
  ok(pushes.some(x => x[0] === p0.s && /更新了收件資料/.test(x[1])), '通知寄件人：神秘對象更新了收件資料');
  const sys = Object.keys(D).filter(k => k.startsWith('xgChat/' + tid + '/m/')).map(k => D[k]).filter(m => m.by === 'sys');
  ok(sys.length === 1 && /更新了收件資料/.test(sys[0].text), '聊天室出現系統訊息：' + sys[0]?.text);
  // 只確認沒改：不吵
  pushes.length = 0; const a2 = { ...after, shipCk: 10 }; await X.xmasEntry(ev(after, a2, { uid: r })); ok(!pushes.some(x => /更新了收件資料/.test(x[1])), '只按確認沒改資料：不通知寄件人');
  // 已寄出後才改：提醒寄件人到聊天室處理
  D['xgOut/' + p0.s].shipAt = Date.now(); pushes.length = 0; const a3 = { ...a2, ship: ship('又改') }; await X.xmasEntry(ev(a2, a3, { uid: r }));
  ok(pushes.some(x => x[0] === p0.s && /已寄出/.test(x[2])), '已寄出後才改 → 提醒寄件人到聊天室聯絡');
  // 登錄期改資料：不會動到 xgOut
  const D3 = { 'xg/main': { phase: 'reg' }, 'xgE/q': { status: 'ok', ship: ship('q') } }; const pu3 = [];
  const X3 = require(path.join(__dirname, '../../push/xmas.js'))({ db: fakeDb(D3), push: async (u, t) => pu3.push([u, t]), displayName: async u => u, logger: { warn() {}, info() {} }, onDocumentWritten: (p, f) => f, onSchedule: (o, f) => f });
  await X3.xmasEntry(ev(D3['xgE/q'], { ...D3['xgE/q'], ship: ship('q2') }, { uid: 'q' })); ok(!pu3.some(x => /更新了收件資料/.test(x[1])) && !Object.keys(D3).some(k => k.startsWith('xgOut')), '還沒配對時改資料：不會通知別人');
  console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
