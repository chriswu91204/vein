const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
(async () => { const d = (await db.doc('xg/main').get()).data() || {}; const E = (await db.collection('xgE').where('status', '==', 'ok').get()).docs.map(x => x.data());
  console.log('CFM yes', E.filter(e => e.cfm === true).length, 'no', E.filter(e => e.cfm === false).length, 'wait', E.filter(e => e.cfm == null).length, 'lastNudge', d.cfmNudge ? new Date(d.cfmNudge + 8 * 3600e3).toISOString().slice(11, 16) : '-'); })().finally(() => { process.exitCode = 0; });
