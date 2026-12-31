// 交換禮物狀態（只印統計）；IMG_PATHS=off 時把活動關掉（on:false）
const admin = require('firebase-admin'); if (!admin.apps.length) admin.initializeApp(); const db = admin.firestore(), mode = (process.env.IMG_PATHS || '').trim();
(async () => { const c = (await db.doc('xg/main').get()).data() || {};
  const E = (await db.collection('xgE').get()).docs.map(d => d.data()); const M = (await db.collection('xgM').get().catch(() => ({ docs: [] }))).docs.map(d => d.data());
  const cnt = (a, f) => a.filter(f).length;
  console.log('CFG on', c.on, 'phase', c.phase, 'nOk', c.nOk, 'nRcv', c.nRcv, 'shipBy', c.shipBy ? new Date(c.shipBy).toISOString() : '-');
  console.log('PAIRS', M.length, 'shipped', cnt(M, x => x.shipAt), 'received', cnt(M, x => x.rcvAt || x.doneAt), 'entries', E.length);
  const IN = (await db.collection('xgIn').get()).docs.map(d => d.data()); console.log('IN', IN.length, 'shipped', cnt(IN, x => x.shipAt), 'received', cnt(IN, x => x.rcvAt || x.done));
  if (mode === 'off') { await db.doc('xg/main').update({ on: false, offAt: Date.now() }); console.log('OFF', (await db.doc('xg/main').get()).data().on); }
})().catch(x => console.log('ERR', x.message));
