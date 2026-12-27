// 拍賣會拍品的父母本照片稽核（只輸出統計與公開的植物編號）。IMG_PATHS=天數（預設 60）
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const days = +(process.env.IMG_PATHS || 60) || 60, since = Date.now() - days * 864e5;
const ms = v => (v && v.toMillis) ? v.toMillis() : (+v || 0);
const extImg = x => x && (x.img || ((x.media || []).find(m => m && (m.thumb || m.url || m.poster)) || null));
(async () => { const lives = (await db.collection('lives').get()).docs.filter(d => ms(d.data().startAt) >= since).sort((a, b) => ms(a.data().startAt) - ms(b.data().startAt));
  for (const lv of lives) { const e = lv.data(); const L = (await db.collection('lives/' + lv.id + '/lots').get()).docs.map(d => d.data()).filter(l => ['ok', 'wait', 'live', 'sold', 'pass', 'skip', 'pending'].includes(l.status));
    const st = { lots: L.length, withPar: 0, linImg: 0, miss: 0, why: {} }; const ex = [];
    for (const l of L) { const ps = await db.doc(`shops/${l.shop}/plants/${l.pid}`).get(); if (!ps.exists) continue; const p = ps.data();
      const sides = [['mom', p.momId || p.parentId, p.momCode || p.parentCode, p.momExt], ['dad', p.kind === 'pup' ? null : p.dadId, p.kind === 'pup' ? null : p.dadCode, p.kind === 'pup' ? null : p.dadExt]];
      for (const [k, id, code, ext] of sides) { if (!id && !code && !ext) continue; st.withPar++; const li = l.lin && l.lin[k]; if (li && li.img) { st.linImg++; continue; }
        let why = 'noLin'; if (li) why = 'linNoImg';
        let src = 'none';
        if (id) { let sh = l.shop; try { const o = await db.doc('owners/' + id).get(); if (o.exists && o.data().shop) sh = o.data().shop; } catch (x) {}
          const d = await db.doc(`shops/${sh}/plants/${id}`).get(); if (!d.exists) src = 'parentGone'; else { const x = d.data(); const n = (x.media || []).length + (x.coverThumb || x.thumb ? 1 : 0); src = (x.hidden || x.private || x.purgeAt ? 'parentHidden' : x.listed === false ? 'parentUnlisted' : 'parentPublic') + (n ? '+photos' : '+noPhotos'); } }
        else if (ext) src = extImg(ext) ? 'extWithMedia' : 'extNoPhoto'; else src = 'codeOnly';
        const key = why + ':' + src; st.why[key] = (st.why[key] || 0) + 1; st.miss++; if (ex.length < 6) ex.push(l.code + ' ' + k + ' ' + key); } }
    console.log('LIVE', lv.id, new Date(ms(e.startAt) + 8 * 3600e3).toISOString().slice(0, 16), (e.title || '').slice(0, 20), JSON.stringify(st), ex.join(' | ')); }
})().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
