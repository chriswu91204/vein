// 交換禮物：產生預覽配對並請參加者確認（等同後台按鈕）。IMG_PATHS=dry|apply
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const MODE = (process.env.IMG_PATHS || 'dry').trim();
(async () => { const r = db.doc('xg/main'), d = (await r.get()).data() || {};
  console.log('BEFORE phase', d.phase, 'cfmOpen', d.cfmOpen, 'nOk', d.nOk);
  if (MODE !== 'apply') return;
  await r.update({ draftNow: false }); await r.update({ draftNow: true });
  for (let i = 0; i < 20; i++) { await new Promise(x => setTimeout(x, 3000)); const x = (await r.get()).data(); if (x.cfmOpen && !x.draftNow) { const dr = (await db.doc('xgDraft/main').get()).data() || {}; console.log('DRAFT pairs', Object.keys(dr.pairs || {}).length, 'cfmOpen', x.cfmOpen); return; } }
  console.log('TIMEOUT'); })().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
