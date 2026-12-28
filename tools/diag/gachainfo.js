// 轉蛋機現況（只輸出機台、獎項名稱與數量、待處理筆數；不輸出會員資料）＋找周邊商品（IMG_PATHS=關鍵字）
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const kw = (process.env.IMG_PATHS || '科培基').trim();
(async () => { for (const d of (await db.collection('gacha').where('status', 'in', ['on', 'pause', 'done', 'draft']).get()).docs) { const g = d.data();
    const held = (await db.collection('gRes').where('gid', '==', d.id).where('st', '==', 'held').get()).size; const tix = (await db.collection('gTix').where('gid', '==', d.id).get()).docs.reduce((a, x) => a + (+x.data().n || 0), 0);
    console.log('GACHA', d.id, g.status, g.title, 'shop', (g.shop || '').slice(0, 6), 'price', g.price, 'total', g.total, 'sold', g.sold, 'opened', g.opened, 'held', held, 'unusedTix', tix);
    for (const p of g.prizes || []) console.log('  PRIZE', p.k, p.name, p.kind, 'n', p.n, 'left', (g.left || {})[p.k], 'items', (p.items || []).slice(0, 3).map(i => (i.kind === 'goods' ? 'goods:' + i.gid : 'plant:' + i.pid) + ' img:' + (i.img ? i.img.slice(0, 110) : '-') + ' val:' + (i.val || '')).join(' ; '));
    if (g.last) console.log('  LAST', JSON.stringify(g.last).slice(0, 200)); }
  for (const s of (await db.collection('shops').get()).docs) { const q = await db.collection(`shops/${s.id}/plants`).where('kind', '==', 'goods').get();
    for (const p of q.docs) { const x = p.data(); const nm = [x.gname, x.species, x.cultivar, x.name].filter(Boolean).join(' '); if (nm.includes(kw)) console.log('GOODS', s.id.slice(0, 6), p.id, nm, 'stock', x.stock, 'price', x.price, 'img', String(x.coverThumb || x.thumb || ((x.imgs || [])[0] || {}).t || '').slice(0, 140)); } }
  const sl = (await db.collection('shops').where('name', '==', 'SlowLeaf').get()).docs.map(d => d.id); console.log('SLOWLEAF', sl.join(','));
  const lv = await db.collection('lives').orderBy('startAt', 'desc').limit(3).get(); for (const d of lv.docs) { const e = d.data(); console.log('LIVE', d.id, new Date(e.startAt + 8 * 3600e3).toISOString().slice(0, 16), e.title, 'phase', e.phase, 'regOpen', e.regOpen, 'dur', e.dur, 'snipe', e.snipe, 'step', e.step, 'approve', e.approve, 'tpl', e.tpl, 'by', (e.gr || {}).by ? 'set' : '-', 'games', ((e.gr || {}).games || []).join('/')); }
})().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
