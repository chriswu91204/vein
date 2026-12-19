const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const id = (process.env.IMG_PATHS || '').trim();
(async () => { const e = (await db.doc('lives/' + id).get()).data() || {}; console.log('EV phase', e.phase, 'regOpen', e.regOpen, 'approve', e.approve, 'ordered', e.ordered, 'regEnd', new Date((e.regEnd || 0) + 8 * 3600e3).toISOString().slice(0, 16));
  const L = (await db.collection('lives/' + id + '/lots').get()).docs.map(d => d.data()); const st = {}; L.forEach(l => st[l.status] = (st[l.status] || 0) + 1); console.log('LOTS', L.length, JSON.stringify(st));
  L.slice(0, 10).forEach(l => console.log('L', l.code, l.status, l.why || '', l.shop.slice(0, 4), Object.keys(l).join(','))); })().finally(() => { process.exitCode = 0; });
