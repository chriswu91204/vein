// 跨年場＋模擬場：會爆遊戲的關卡順序改成照獎品價值由低到高（花牌放最後一關）；機率不變
const admin = require('firebase-admin'); if (!admin.apps.length) admin.initializeApp(); const db = admin.firestore(), mode = (process.env.IMG_PATHS || 'dry').trim();
const WANT = ['科培基', '隨機花燭小苗', '隨機紅皇后小苗', 'Apple AirPods 5', '隨機花燭'];
(async () => { const ids = ['l1tcN7JQDfkptNiHKaJb', ...(await db.collection('lives').where('sim', '==', true).get()).docs.map(d => d.id)];
  for (const id of ids) { const e = (await db.doc('lives/' + id).get()).data(), P = (e.gr && e.gr.prizes) || [], r = db.doc('lives/' + id + '/gsec/cfg');
    const ord = WANT.map(k => P.findIndex(x => String(x.t).startsWith(k))); const okk = ord.every(i => i >= 0) && new Set(ord).size === P.length;
    console.log('PLAN', e.sim ? 'sim' : 'real', ord.join(','), ord.map(i => P[i] && P[i].t).join(' > '), okk ? 'OK' : 'MISMATCH');
    if (okk && mode === 'apply') { await r.update({ ord }); console.log('SET', e.sim ? 'sim' : 'real', JSON.stringify((await r.get()).data().ord)); } } })().catch(x => console.log('ERR', x.message));
