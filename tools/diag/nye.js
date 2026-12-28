// 跨年夜｜必中小遊戲拍賣會：開新場（只收 SlowLeaf 的植物）＋把回饋轉蛋收掉、加上公告。IMG_PATHS=dry|apply
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const MODE = (process.env.IMG_PATHS || 'dry').trim(), SRC = 'VPlYy1slwz841X4mufVs', GACHA = 'nEgsL2chlnl7ZNK9T87a', SL = 'RuAWBHRwGfWaVyRxFXtEjyOFWAz2';
const START = Date.parse('2026-12-31T21:30:00+08:00');
const GAMES = ['rain', 'slot', 'wheel', 'plinko', 'fish', 'cross', 'mines', 'pump']; // 拿掉開飛機
(async () => {
  const s = (await db.doc('lives/' + SRC).get()).data(); if (!s) { console.log('ABORT no src'); return; }
  const ex = await db.collection('lives').where('startAt', '==', START).get(); if (ex.size) { console.log('ABORT 已有同時間場次', ex.docs.map(d => d.id + ':' + d.data().title).join(',')); return; }
  const g = (await db.doc('gacha/' + GACHA).get()).data(); if (!g) { console.log('ABORT no gacha'); return; }
  const PZ = {}; for (const p of g.prizes || []) PZ[p.k] = p; const img = k => (((PZ[k] || {}).items || [])[0] || {}).img || '';
  const kp = (await db.doc(`shops/${SL}/plants/e5WzILO6fc3pBw5juMDK`).get()).data() || {}; const kimg = String(kp.coverThumb || kp.thumb || ((kp.imgs || [])[0] || {}).t || '');
  // 比重：一定有獎的遊戲照轉蛋機率 ×3（大獎）／×5（隨機小苗），剩下都是科培基；會爆的遊戲再 1.5 倍（伺服器算）
  const prizes = [
    { t: 'Apple AirPods 5', d: '回饋轉蛋 A 賞', ic: 'box', img: img('A'), x: '3 倍', w: 60 },
    { t: '隨機花燭 帶活性保持花牌', d: '回饋轉蛋 B 賞', ic: 'box', img: img('B'), x: '3 倍', w: 90 },
    { t: '隨機紅皇后小苗', d: '回饋轉蛋 C 賞', ic: 'rq', img: img('C'), x: '5 倍', w: 250 },
    { t: '隨機花燭小苗', d: '回饋轉蛋 D 賞', ic: 'sd', img: img('D'), x: '5 倍', w: 1650 },
    { t: '科培基 1 顆', d: 'Xponge 科培基 無土透氣育苗塊', ic: 'box', img: kimg, pid: 'e5WzILO6fc3pBw5juMDK', w: 7950 },
  ];
  const keep = ['tpl', 'cover', 'dur', 'snipe', 'step', 'approve'];
  const doc = {}; keep.forEach(k => { if (s[k] !== undefined) doc[k] = s[k]; });
  doc.title = '跨年夜｜必中小遊戲拍賣會'; doc.sub = '每一件得標都 100% 觸發小遊戲，回饋轉蛋大獎機率 3 倍';
  doc.html = require('fs').readFileSync(__dirname + '/tpl/live_nye_games.html', 'utf8');
  doc.rules = { ...(s.rules || {}), shops: [SL] }; doc.regOpen = true; doc.phase = 'reg'; doc.startAt = START;
  if (s.regEnd && s.startAt) doc.regEnd = START - (s.startAt - s.regEnd);
  doc.gr = { on: true, by: SL, mode: GAMES[0], games: GAMES, prizes: prizes.map(({ w, ...p }) => { Object.keys(p).forEach(k => { if (p[k] === '' || p[k] == null) delete p[k]; }); return p; }), nil: false, lmx: 1.5,
    txt: '跨年夜每一件得標都會觸發小遊戲（共 8 種），一定拿得到獎品！回饋轉蛋的大獎機率 3 倍、隨機小苗 5 倍；過馬路、挖寶、吹氣球中獎機率再 1.5 倍，但要記得收手。' };
  const cfg = { p: 1000, w: prizes.map(p => p.w), nil: 0, gw: Object.fromEntries(GAMES.map(m => [m, 10])), lm: 1.5, at: Date.now() };
  doc.createdAt = Date.now(); doc.updatedAt = Date.now();
  const d2 = { ...doc }; delete d2.html; console.log('NEW', JSON.stringify(d2).slice(0, 1800)); console.log('CFG', JSON.stringify(cfg));
  console.log('GACHA', g.title, g.status, 'sold', g.sold, 'opened', g.opened);
  if (MODE !== 'apply') { console.log('DRY_RUN'); return; }
  const ref = db.collection('lives').doc(); await ref.set(doc); await ref.collection('gsec').doc('cfg').set(cfg); console.log('CREATED', ref.id);
  // 轉蛋機收掉：照賣家按「結束」的流程（伺服器檢查、沒抽出的周邊庫存還回去、植物解鎖），再加公告
  await db.doc(`gacha/${GACHA}`).update({ endNote: '回饋大轉蛋已經收掉囉！以後回饋轉蛋的大獎會改成在拍賣會「得標小遊戲」裡出現，跨年夜場每一件得標都會觸發，大獎機率 3 倍、隨機小苗 5 倍。' });
  const rq = db.collection('gReq').doc(); await rq.set({ uid: SL, gid: GACHA, act: 'end', at: Date.now() }); console.log('GREQ', rq.id);
  for (let i = 0; i < 20; i++) { await new Promise(r => setTimeout(r, 3000)); const x = (await rq.get()).data() || {}; const st = (await db.doc('gacha/' + GACHA).get()).data().status; if (st === 'end' || x.err || x.done) { console.log('GACHA_STATUS', st, 'req', JSON.stringify({ err: x.err || null, done: x.done || null })); break; } }
})().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
