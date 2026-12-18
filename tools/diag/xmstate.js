// 交換禮物狀態（只印統計）
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const T = t => t ? new Date(t + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : '-';
(async () => { const d = (await db.doc('xg/main').get()).data() || {};
  console.log('CFG phase', d.phase, 'regEnd', T(d.regEnd), 'matchAt', T(d.matchAt), 'shipBy', T(d.shipBy), 'nOk', d.nOk, 'nPend', d.nPend, 'matching', d.matching, 'matchFail', d.matchFailWhy || '');
  const E = (await db.collection('xgE').get()).docs.map(x => x.data()); const st = {}; E.forEach(e => st[e.status || 'pending'] = (st[e.status || 'pending'] || 0) + 1);
  const ok = E.filter(e => e.status === 'ok'), noShip = ok.filter(e => !(e.ship && e.ship.name && e.ship.phone && e.ship.k && e.ship.place));
  console.log('ENTRIES', JSON.stringify(st), 'okNoShip', noShip.length);
  const f = await db.doc('xgFix/main').get(); console.log('FIX', f.exists ? Object.keys(f.data().pairs || {}).length : 0);
  console.log('PAIRS', (await db.collection('xgPair').get()).size, 'OUT', (await db.collection('xgOut').get()).size);
})().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
