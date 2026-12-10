// 改交換禮物精選說明文字（去掉「完全隨機」）＋印出統計。IMG_PATHS=dry|apply
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const MODE = (process.env.IMG_PATHS || 'dry').trim();
(async () => { const r = db.doc('xg/main'), d = (await r.get()).data() || {}; console.log('NOTE', d.feat && d.feat.note, 'PHASE', d.phase, 'nOk', d.nOk, 'nPend', d.nPend, 'matchAt', new Date(d.matchAt || 0).toISOString());
  const E = (await db.collection('xgE').get()).docs.map(x => x.data()); console.log('VALS', E.filter(e => e.status === 'ok').map(e => +e.val || 0).sort((a, b) => b - a).join(','));
  if (MODE === 'apply' && d.feat) { await r.update({ 'feat.note': '神秘配對，說不定就是你收到！快來參加', matchWhy: admin.firestore.FieldValue.delete() }); console.log('UPDATED'); } })()
  .catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
