// 跨年場＋模擬場：獎品比重（每 10000）— AirPods 60、花牌 90、紅皇后 900、花燭小苗 3000、科培基 其餘
const admin = require('firebase-admin'); if (!admin.apps.length) admin.initializeApp(); const db = admin.firestore(), mode = (process.env.IMG_PATHS || 'dry').trim();
const WANT = [['Apple AirPods 5', 60], ['隨機花燭 帶', 90], ['隨機紅皇后小苗', 900], ['隨機花燭小苗', 3000], ['科培基', 5950]];
(async () => { const ids = ['l1tcN7JQDfkptNiHKaJb', ...(await db.collection('lives').where('sim', '==', true).get()).docs.map(d => d.id)];
  for (const id of ids) { const e = (await db.doc('lives/' + id).get()).data(), P = (e.gr && e.gr.prizes) || [], r = db.doc('lives/' + id + '/gsec/cfg');
    const w = P.map(x => { const f = WANT.find(([k]) => String(x.t).startsWith(k)); return f ? f[1] : null; }); const okk = w.every(v => v != null) && w.reduce((a, b) => a + b, 0) === 10000;
    console.log('PLAN', e.sim ? 'sim' : 'real', P.map((x, i) => x.t + '=' + w[i]).join(' | '), okk ? 'OK' : 'MISMATCH');
    if (okk && mode === 'apply') { await r.update({ w }); console.log('SET', e.sim ? 'sim' : 'real', JSON.stringify((await r.get()).data().w)); } } })().catch(x => console.log('ERR', x.message));
