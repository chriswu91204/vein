// 交換禮物：管理員代為確認寄出。IMG_PATHS="名稱|dry/apply"
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const [Q, MODE] = (process.env.IMG_PATHS || '').split('|').map(s => (s || '').trim());
(async () => { const E = (await db.collection('xgE').where('status', '==', 'ok').get()).docs; const hit = [];
  for (const d of E) { const p = (await db.doc('profiles/' + d.id).get()).data() || {}; if ([p.name, p.displayName].filter(Boolean).some(n => String(n).includes(Q))) hit.push({ d, n: p.name }); }
  hit.forEach(x => console.log('HIT', x.n, 'cfm=', x.d.data().cfm, 'gift', x.d.data().name));
  if (MODE !== 'apply') return; if (hit.length !== 1) { console.log('ABORT', hit.length); return; }
  if (hit[0].d.data().cfm != null) { console.log('ALREADY', hit[0].d.data().cfm); return; }
  await hit[0].d.ref.update({ cfm: true, cfmAt: Date.now(), cfmBy: 'admin' }); console.log('CONFIRMED', hit[0].n);
  const E2 = (await db.collection('xgE').where('status', '==', 'ok').get()).docs.map(x => x.data()); console.log('CFM yes', E2.filter(e => e.cfm === true).length, 'no', E2.filter(e => e.cfm === false).length, 'wait', E2.filter(e => e.cfm == null).length);
})().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
