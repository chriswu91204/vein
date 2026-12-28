// 跨年場：把公開的獎品圖片下載成檔案（拍示範影片用）。只輸出公開圖片。
const admin = require('firebase-admin'); if (!admin.apps.length) admin.initializeApp();
const fs = require('fs'), path = require('path'); const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const d = (await admin.firestore().doc('lives/l1tcN7JQDfkptNiHKaJb').get()).data(); const P = d.gr.prizes || [];
  for (let i = 0; i < P.length; i++) { const u = P[i].img; if (!u) { console.log('IMG', i, 'none'); continue; }
    try { const r = await fetch(u); const b = Buffer.from(await r.arrayBuffer()); const ext = (r.headers.get('content-type') || '').includes('png') ? 'png' : (r.headers.get('content-type') || '').includes('webp') ? 'webp' : 'jpg'; fs.writeFileSync(path.join(OUT, 'p' + i + '.' + ext), b); console.log('IMG', i, P[i].t, b.length, ext); } catch (e) { console.log('IMG', i, 'ERR', e.message); } }
  fs.writeFileSync(path.join(OUT, 'prizes.json'), JSON.stringify(P.map(x => ({ t: x.t, d: x.d, ic: x.ic, x: x.x })), null, 1));
})().catch(e => console.log('ERR', e.message));
