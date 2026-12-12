// 拍賣會拍品修正：第 FROM 件以後的照片換成第 SRC 件的、指定範圍備註。IMG_PATHS="liveId|mode"（mode=dry|apply）
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const [id, MODE] = (process.env.IMG_PATHS || '').trim().split('|');
const SRC = 14, IMG_FROM = 15, IMG_TO = 32, MEMO_FROM = 14, MEMO_TO = 32, MEMO = '未出表現小苗隨機出貨';
(async () => {
  const L = (await db.collection('lives/' + id + '/lots').get()).docs.map(d => ({ id: d.id, ...d.data() })).filter(l => ['ok', 'wait', 'live', 'sold', 'pass', 'skip'].includes(l.status))
    .sort((a, b) => ((+a.ord || 0) - (+b.ord || 0)) || ((a.at || 0) - (b.at || 0)));
  console.log('N', L.length);
  const P = []; for (const [i, l] of L.entries()) { const r = db.doc('shops/' + l.shop + '/plants/' + l.pid); const p = (await r.get()).data() || {}; P.push({ n: i + 1, l, r, p }); }
  for (const x of P) if (x.n >= 12) console.log('LOT', x.n, x.l.shop.slice(0, 5), x.p.code, '|', (x.p.species || '').slice(0, 30), '|', (x.p.cultivar || '').slice(0, 30), '| cross=', JSON.stringify(x.p.cross || ''), '| media', (x.p.media || []).length, String((x.p.media || [])[0]?.url || '').slice(-40), '| photoCount', x.p.photoCount, '| lotname', (x.l.name || '').slice(0, 20));
  const s = P.find(x => x.n === SRC); if (!s) { console.log('ABORT nosrc'); return; }
  if (MODE !== 'apply') return;
  const keys = ['media', 'coverThumb', 'thumb', 'cover', 'photoCount', 'coverAt'];
  for (const x of P) { const up = {};
    if (x.n >= IMG_FROM && x.n <= IMG_TO && x.l.shop === s.l.shop) for (const k of keys) if (k in s.p) up[k] = s.p[k];
    if (x.n >= MEMO_FROM && x.n <= MEMO_TO) up.cross = MEMO;
    if (Object.keys(up).length) { up.updatedAt = Date.now(); await x.r.update(up); console.log('UPD', x.n, Object.keys(up).join(',')); } }
  // 拍品上的快取圖
  for (const x of P) if (x.n >= IMG_FROM && x.n <= IMG_TO && x.l.shop === s.l.shop) { const lu = {}; for (const k of ['img', 'thumb', 'cover']) if (k in s.l) lu[k] = s.l[k]; if (Object.keys(lu).length) { await db.doc('lives/' + id + '/lots/' + x.l.id).update(lu); console.log('LOTUPD', x.n, Object.keys(lu).join(',')); } }
})().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
