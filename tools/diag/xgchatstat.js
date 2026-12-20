// 交換禮物聊天室狀態（只印統計）
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
(async () => { const c = (await db.doc('xg/main').get()).data() || {}; console.log('CFG phase', c.phase, 'chatInit', !!c.chatInit, 'shipCk', !!c.shipCk);
  const P = await db.collection('xgPair').get(); let wc = 0, ok = 0; for (const p of P.docs) { const x = p.data(); if (x.chat) { wc++; const o = (await db.doc('xgOut/' + p.id).get()).data() || {}, i = (await db.doc('xgIn/' + x.to).get()).data() || {}, m = (await db.doc('xgChatMeta/' + x.chat).get()).data() || {}; if (o.chat === x.chat && i.chat === x.chat && m.s === p.id && m.r === x.to) ok++; } }
  const E = await db.collection('xgE').get(); let ck = 0; E.forEach(d => { if (d.data().shipCk) ck++; });
  console.log('PAIRS', P.size, 'withChat', wc, 'consistent', ok, 'shipChecked', ck); })().finally(() => { process.exitCode = 0; });
