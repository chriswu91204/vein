// 跨年場＋模擬場：遊戲比重改成「一定有獎 13、會爆 10」（會爆的遊戲出現機率稍低）
const admin = require('firebase-admin'); if (!admin.apps.length) admin.initializeApp(); const db = admin.firestore(), mode = (process.env.IMG_PATHS || 'dry').trim();
const GW = { rain: 13, slot: 13, wheel: 13, plinko: 13, fish: 13, cross: 10, mines: 10, pump: 10 };
(async () => { const ids = ['l1tcN7JQDfkptNiHKaJb', ...(await db.collection('lives').where('sim', '==', true).get()).docs.map(d => d.id)]; const tot = Object.values(GW).reduce((a, b) => a + b, 0);
  console.log('PLAN', Object.entries(GW).map(([k, v]) => k + ' ' + (v / tot * 100).toFixed(1) + '%').join(' '));
  for (const id of ids) { const r = db.doc('lives/' + id + '/gsec/cfg'), c = (await r.get()).data(); if (!c) { console.log('SKIP no cfg'); continue; }
    if (mode === 'apply') await r.update({ gw: GW }); console.log(mode === 'apply' ? 'SET' : 'DRY', id === 'l1tcN7JQDfkptNiHKaJb' ? 'real' : 'sim', JSON.stringify((await r.get()).data().gw)); } })().catch(x => console.log('ERR', x.message));
