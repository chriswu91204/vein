// 看外部親本資料存了哪些欄位（只輸出欄位名稱與數量，不輸出內容）。IMG_PATHS=編號,編號
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const codes = (process.env.IMG_PATHS || '').split(',').map(s => s.trim()).filter(Boolean);
(async () => { const map = {}; for (const lv of (await db.collection('lives').get()).docs) for (const d of (await db.collection('lives/' + lv.id + '/lots').get()).docs) { const l = d.data(); if (codes.includes(l.code)) map[l.code] = l; }
  for (const c of codes) { const l = map[c]; if (!l) { console.log('KEY', c, 'notfound'); continue; } const p = (await db.doc(`shops/${l.shop}/plants/${l.pid}`).get()).data() || {};
  const sh = x => x == null ? 'null' : typeof x !== 'object' ? typeof x : Array.isArray(x) ? 'arr' + x.length : '{' + Object.keys(x).map(k => k + ':' + (Array.isArray(x[k]) ? 'arr' + x[k].length + (x[k][0] ? '[' + Object.keys(x[k][0]).join('/') + ']' : '') : typeof x[k])).join(',') + '}';
  console.log('KEY', c, 'kind', p.kind, 'momExt', sh(p.momExt), 'dadExt', sh(p.dadExt), 'other', Object.keys(p).filter(k => /mom|dad|par|lin|cross|sire|dam/i.test(k)).join(',')); } })().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
