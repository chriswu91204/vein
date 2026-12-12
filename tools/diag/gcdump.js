// 轉蛋機狀態（唯讀）：機台說明、各賞數量／剩餘、周邊庫存。不讀 gSec（獎單順序保密）、不輸出個資
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
(async () => {
  const gs = await db.collection('gacha').get();
  for (const d of gs.docs) { const g = d.data(); if (!['on', 'pause'].includes(g.status)) { console.log('SKIP', d.id.slice(0, 6), g.status); continue; }
    const o = { id: d.id, shop: g.shop, status: g.status, title: g.title, price: g.price, total: g.total, sold: g.sold, opened: g.opened, left: g.left, maxPer: g.maxPer, keys: Object.keys(g) };
    for (const k of Object.keys(g)) if (typeof g[k] === 'string' && g[k].length > 20 && k !== 'commit') o['txt_' + k] = g[k];
    o.prizes = (g.prizes || []).map(p => ({ k: p.k, kind: p.kind, n: p.n, name: p.name, items: (p.items || []).map(it => ({ kind: it.kind, gid: it.gid, var: it.var, n: it.n, name: it.name, val: it.val })) }));
    for (const p of o.prizes) for (const it of p.items) if (it.kind === 'goods') { const s = await db.doc(`shops/${g.shop}/plants/${it.gid}`).get(); const x = s.data() || {}; it.stockNow = { stock: x.stock, status: x.status, listed: x.listed, vars: (x.vars || []).map(v => ({ k: v.k, n: v.n, stock: v.stock })) }; }
    console.log(JSON.stringify(o, null, 1)); }
})().catch(e => { console.error(e.message); process.exit(1); });
