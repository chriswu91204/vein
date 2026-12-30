// 小遊戲統計：跨年場與模擬場的遊戲比重、實際出現次數（只印統計）
const admin = require('firebase-admin'); if (!admin.apps.length) admin.initializeApp(); const db = admin.firestore();
(async () => { const ids = ['l1tcN7JQDfkptNiHKaJb', ...(await db.collection('lives').where('sim', '==', true).get()).docs.map(d => d.id)];
  for (const id of ids) { const e = (await db.doc('lives/' + id).get()).data(), c = (await db.doc('lives/' + id + '/gsec/cfg').get()).data() || {};
    const lots = (await db.collection('lives/' + id + '/lots').get()).docs.map(d => d.data()); const by = {}; lots.forEach(l => { if (l.gift) by[l.gift.mode] = (by[l.gift.mode] || 0) + 1; });
    const sec = (await db.collection('lives/' + id + '/gsec').get()).docs.filter(d => d.id !== 'cfg' && d.id !== 'rare').map(d => d.data()); const kinds = {}; sec.forEach(s => { const k = s.rods ? 'fish' : s.L != null ? 'ladder' : 'other'; kinds[k] = (kinds[k] || 0) + 1; });
    console.log('EV', e.sim ? 'sim' : 'real', 'phase', e.phase, 'games', JSON.stringify(e.gr && e.gr.games), 'gw', JSON.stringify(c.gw), 'lotsGift', JSON.stringify(by), 'gsec', JSON.stringify(kinds), 'nGift', e.nGift || 0, 'cur', e.cur && e.cur.gift ? e.cur.gift.mode : '-'); } })().catch(x => console.log('ERR', x.message));
