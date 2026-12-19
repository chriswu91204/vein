// 交換禮物配對後檢查（只印統計）
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const T = t => t ? new Date(t + 8 * 3600e3).toISOString().slice(5, 16).replace('T', ' ') : '-';
(async () => { const d = (await db.doc('xg/main').get()).data() || {};
  console.log('CFG phase', d.phase, 'matchedAt', T(d.matchedAt), 'nPair', d.nPair, 'nOut', d.nOut, 'cfmOpen', d.cfmOpen, 'fail', d.matchFailWhy || '-');
  const E = (await db.collection('xgE').get()).docs.map(x => ({ uid: x.id, ...x.data() }));
  const ok = E.filter(e => e.status === 'ok'), canc = E.filter(e => e.cancel);
  console.log('ENTRIES ok', ok.length, 'okCfm', ok.filter(e => e.cfm === true).length, 'okNotCfm', ok.filter(e => e.cfm !== true).length, 'cancelled', canc.length);
  const P = (await db.collection('xgPair').get()).docs.map(x => ({ s: x.id, ...x.data() })); const by = {}; E.forEach(e => by[e.uid] = e);
  const bad = P.filter(x => by[x.s]?.cfm !== true || by[x.to]?.cfm !== true || by[x.s]?.status !== 'ok' || by[x.to]?.status !== 'ok');
  console.log('PAIRS', P.length, 'withUnconfirmed', bad.length, 'self', P.filter(x => x.s === x.to).length, 'uniqueTo', new Set(P.map(x => x.to)).size);
  const nm = async u => ((await db.doc('profiles/' + u).get()).data() || {}).name || '?';
  for (const x of P) { const a = await nm(x.s), b = await nm(x.to); if (/卡皮|吳易鴻/.test(a + b)) console.log('FIXCHK', a, '→', b); }
  for (const e of canc) console.log('CANCEL', await nm(e.uid));
  console.log('OUT', (await db.collection('xgOut').get()).size, 'IN', (await db.collection('xgIn').get()).size);
})().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
