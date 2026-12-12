// 站長要求（2026-12-12）：「SlowLeaf 回饋大轉蛋」說明改成只限拍賣會；E 賞（隨機花盆）274 → 574，剩餘也補 300（總抽數 300 → 600）
// 沒開的獎單（舊的＋新的 300 張）重新洗牌、換新 salt 與 commit；已撕的獎單不動。只印統計，不印任何獎單位置。
// IMG_PATHS=go 才真的寫入，否則只檢查（dry run）
const crypto = require('crypto'); const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const GID = 'nEgsL2chlnl7ZNK9T87a', ADD = 300, GO = process.env.IMG_PATHS === 'go';
const DESC = 'SlowLeaf活動 即日起只要在拍賣會消費滿500就能抽一抽 1000可以抽兩抽以此類推 直接下單抽數後點選已付款即可';
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const commitOf = (salt, ks) => crypto.createHash('sha256').update(salt + ':' + ks.join('')).digest('hex');
(async () => {
  const r = await db.runTransaction(async tx => {
    const gref = db.doc('gacha/' + GID), sref = db.doc('gSec/' + GID);
    const gs = await tx.get(gref), ss = await tx.get(sref); const g = gs.data(), sec = ss.data();
    if (!['on', 'pause'].includes(g.status)) return 'status ' + g.status;
    const pi = (g.prizes || []).findIndex(p => p.k === 'E'); const P = g.prizes[pi];
    if (P.n !== 274 || g.total !== 300 || sec.map.length !== 300) return 'unexpected n/total ' + P.n + '/' + g.total + '/' + sec.map.length;
    const open = g.open || {}, tpl = sec.map.find(e => e.k === 'E'); if (!tpl) return 'no E template';
    const total = g.total + ADD, freePos = [], pool = [];
    sec.map.forEach((e, i) => { if (!open[i + 1]) { freePos.push(i); pool.push(e); } });
    for (let i = 0; i < ADD; i++) { pool.push({ ...tpl }); freePos.push(g.total + i); }
    shuffle(pool); const map = sec.map.slice(); freePos.forEach((pos, i) => { map[pos] = pool[i]; });
    const cnt = {}; map.forEach(e => { cnt[e.k] = (cnt[e.k] || 0) + 1; });
    const left = { ...g.left, E: (+g.left.E || 0) + ADD };
    const prizes = g.prizes.map((p, i) => i !== pi ? p : { ...p, n: P.n + ADD, items: (p.items || []).map((it, j) => j === 0 ? { ...it, n: (+it.n || P.n) + ADD } : it) });
    const unopened = {}; map.forEach((e, i) => { if (!open[i + 1]) unopened[e.k] = (unopened[e.k] || 0) + 1; });
    const ok = Object.keys(left).every(k => (left[k] || 0) === (unopened[k] || 0));
    console.log('CHECK total', total, 'mapLen', map.length, 'perK', JSON.stringify(cnt), 'left', JSON.stringify(left), 'leftMatchesUnopened', ok, 'opened', Object.keys(open).length);
    if (!ok || map.length !== total) return 'check failed';
    if (!GO) return 'DRY OK';
    const salt = crypto.randomBytes(16).toString('hex'), now = Date.now();
    tx.set(sref, { ...sec, map, salt, at: now, reshuf: { at: now, why: 'E +300', prevCommit: g.commit } });
    tx.update(gref, { desc: DESC, prizes, total, left, commit: commitOf(salt, map.map(e => e.k)), updatedAt: now });
    return 'WRITTEN';
  });
  console.log('RESULT', r);
  const g = (await db.doc('gacha/' + GID).get()).data(); console.log('NOW total', g.total, 'left', JSON.stringify(g.left), 'E.n', g.prizes.find(p => p.k === 'E').n, 'desc', g.desc);
})().catch(e => { console.error(e.message); process.exit(1); });
