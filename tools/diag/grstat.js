// 禮物雨診斷（只印統計）
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
(async () => { const id = 'VPlYy1slwz841X4mufVs'; const e = (await db.doc('lives/' + id).get()).data() || {};
  const nm = async u => ((await db.doc('shops/' + u).get()).data() || {}).name || '?';
  console.log('EV phase', e.phase, 'gr', JSON.stringify(e.gr ? { on: e.gr.on, by: e.gr.by ? await nm(e.gr.by) : 'ALL' } : null), 'nGift', e.nGift || 0, 'cur', e.cur ? (e.cur.i + ' ' + (e.cur.result || '') + ' gift=' + JSON.stringify(e.cur.gift || null)) : '-');
  const L = (await db.collection('lives/' + id + '/lots').get()).docs.map(d => d.data()); const by = {};
  for (const l of L) { const s = await nm(l.shop); by[s] = by[s] || { n: 0, sold: 0, gift: 0, st: {} }; by[s].n++; by[s].st[l.status] = (by[s].st[l.status] || 0) + 1; if (l.status === 'sold' || l.win) by[s].sold++; if (l.gift) by[s].gift++; }
  console.log('LOTS', JSON.stringify(by));
  console.log('KEYS sample', JSON.stringify(Object.keys(L.find(l => l.status === 'sold') || {})));
})().finally(() => { process.exitCode = 0; });
