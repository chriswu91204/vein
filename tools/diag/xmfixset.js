// 交換禮物：依名稱加一組指定配對（寄件人名稱|收件人名稱|mode），然後重新產生預覽
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const [A, B, MODE] = (process.env.IMG_PATHS || '').split('|').map(s => (s || '').trim());
(async () => {
  const E = (await db.collection('xgE').where('status', '==', 'ok').get()).docs.map(d => ({ uid: d.id, ...d.data() }));
  const nm = {}; for (const e of E) { const p = (await db.doc('profiles/' + e.uid).get()).data() || {}; nm[e.uid] = [p.name, p.displayName, p.nick, p.memberId, p.id].filter(Boolean).map(String); }
  const find = q => E.filter(e => nm[e.uid].some(n => n.includes(q)));
  const a = find(A), b = find(B);
  console.log('A', A, a.map(e => nm[e.uid][0] + ' val=' + e.val + ' cfm=' + e.cfm).join(' ; ') || 'NONE');
  console.log('B', B, b.map(e => nm[e.uid][0] + ' val=' + e.val + ' cfm=' + e.cfm).join(' ; ') || 'NONE');
  const f = (await db.doc('xgFix/main').get()).data() || {}; const fx = f.pairs || {};
  console.log('FIX now', Object.entries(fx).map(([s, r]) => (nm[s] || ['?'])[0] + '→' + (nm[r] || ['?'])[0]).join(' ; '));
  if (MODE !== 'apply') return;
  if (a.length !== 1 || b.length !== 1) { console.log('ABORT ambiguous'); return; }
  for (const k of Object.keys(fx)) if (fx[k] === b[0].uid) delete fx[k];
  fx[a[0].uid] = b[0].uid;
  await db.doc('xgFix/main').set({ pairs: fx, at: Date.now(), by: 'diag' });
  const r = db.doc('xg/main'); await r.update({ draftNow: false }); await r.update({ draftNow: true });
  for (let i = 0; i < 20; i++) { await new Promise(x => setTimeout(x, 3000)); const x = (await r.get()).data(); if (!x.draftNow) break; }
  const dr = (await db.doc('xgDraft/main').get()).data() || {}; const P = dr.pairs || {};
  console.log('DRAFT n', Object.keys(P).length, 'at', new Date(dr.at + 8 * 3600e3).toISOString().slice(0, 16));
  for (const [s, r2] of Object.entries(fx)) console.log('CHECK', (nm[s] || ['?'])[0], '→', (nm[r2] || ['?'])[0], P[s] === r2 ? 'OK' : 'NOT APPLIED (now →' + (nm[P[s]] || ['-'])[0] + ')');
})().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
