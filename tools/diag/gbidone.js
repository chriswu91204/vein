// 轉蛋倉庫：把寄放中（st=box）的獎品標成「已完成」。用法：dry 先看統計；apply 才寫入
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const MODE = (process.env.IMG_PATHS || process.argv[2] || 'dry').trim();
(async () => { const S = await db.collection('gbi').where('st', '==', 'box').get(); const by = {};
  for (const d of S.docs) { const x = d.data(); const k = x.shop; by[k] = by[k] || { n: 0, users: new Set(), names: {} }; by[k].n++; by[k].users.add(x.uid); by[k].names[x.name] = (by[k].names[x.name] || 0) + 1; }
  for (const [k, v] of Object.entries(by)) console.log('SHOP', ((await db.doc('shops/' + k).get()).data() || {}).name, 'items', v.n, 'users', v.users.size, JSON.stringify(v.names));
  if (MODE !== 'apply') { console.log('DRY'); return; }
  const now = Date.now(); let n = 0; for (let i = 0; i < S.docs.length; i += 400) { const b = db.batch(); for (const d of S.docs.slice(i, i + 400)) { b.update(d.ref, { st: 'done', doneAt: now, doneBy: 'admin' }); n++; } await b.commit(); }
  console.log('DONE', n); })().finally(() => { process.exitCode = 0; });
