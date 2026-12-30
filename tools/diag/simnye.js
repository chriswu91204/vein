// 建立「模擬跨年夜拍賣會」：複製正式跨年場的設定、小遊戲、拍品；sim + hidden（列表看不到、不成立訂單、不鎖植物、不廣播）
// 日誌只印統計，不印模擬場的 id（站長到後台「市集／拍賣會 → 🧪 模擬…」複製連結）
const admin = require('firebase-admin'); if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore(), SRC = 'l1tcN7JQDfkptNiHKaJb', mode = (process.env.IMG_PATHS || 'dry').trim();
(async () => { const s = await db.doc('lives/' + SRC).get(); if (!s.exists) return console.log('ERR no src'); const e = s.data();
  const ex = await db.collection('lives').where('sim', '==', true).get(); const live = ex.docs.filter(d => d.data().simOf === SRC && d.data().phase !== 'done');
  if (live.length) return console.log('ABORT 已經有一場還沒結束的模擬場', live.length);
  const lots = (await db.collection('lives/' + SRC + '/lots').where('status', 'in', ['ok', 'pending', 'wait']).get()).docs;
  const cfg = await db.doc('lives/' + SRC + '/gsec/cfg').get();
  const now = Date.now(), keep = ['sub', 'html', 'cover', 'tpl', 'dur', 'snipe', 'step', 'gr', 'rules', 'approve'];
  const ev = { title: '模擬｜' + String(e.title || '跨年夜拍賣會').replace(/^模擬｜/, ''), sim: true, hidden: true, simOf: SRC, phase: 'wait', regOpen: false, ordered: true, orderedAt: now, nLots: lots.length, bcast: now, startAt: now + 7 * 864e5, gather: 0, createdAt: now, updatedAt: now };
  for (const k of keep) if (e[k] !== undefined) ev[k] = e[k];
  console.log('PLAN lots', lots.length, 'gr', !!(e.gr && e.gr.on), 'games', (e.gr && e.gr.games || []).length, 'cfg', cfg.exists, 'p', cfg.exists ? cfg.data().p : null);
  if (mode !== 'apply') return console.log('DRY_RUN');
  const ref = db.collection('lives').doc(); const b = db.batch(); b.set(ref, ev); if (cfg.exists) b.set(ref.collection('gsec').doc('cfg'), cfg.data());
  const L = lots.map(d => ({ ...d.data(), __id: d.id })).sort((a, b) => (+a.ord || 0) - (+b.ord || 0) || (+a.at || 0) - (+b.at || 0));
  L.forEach((l, i) => { const o = { ...l, status: 'ok', sim: true, ord: i + 1, slot: i + 1 }; for (const k of ['winner', 'final', 'gift', 'n', 'endedAt', 'startedAt', 'why', '__id']) delete o[k]; b.set(ref.collection('lots').doc(l.__id), o); });
  await b.commit();
  const n = (await ref.collection('lots').get()).size, chk = (await ref.get()).data();
  console.log('CREATED id', ref.id.slice(0, 4) + '…', 'lots', n, 'sim', chk.sim, 'hidden', chk.hidden, 'phase', chk.phase);
})().catch(x => console.log('ERR', x.message));
