// 拍賣會拍品補上親本資訊（lin）。IMG_PATHS="liveId|dry/apply"
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const [id, MODE] = (process.env.IMG_PATHS || '').split('|').map(s => (s || '').trim());
async function lotLin(p, shop) { const kind = p.kind || 'mother';
  const one = async (pid, code, ext) => {
    if (pid) { let sh = shop; try { const o = await db.doc('owners/' + pid).get(); if (o.exists && o.data().shop) sh = o.data().shop; } catch (e) {}
      try { const d = await db.doc(`shops/${sh}/plants/${pid}`).get(); if (d.exists) { const x = d.data(), hid = !!(x.hidden || x.private || x.purgeAt);
          return { id: hid ? null : pid, code: String(x.code || code || ''), name: String(x.cultivar || x.species || '').replace(/^(Anthurium\s+)+(?=\S)/i, m => /^anthurium\s+anthurium/i.test(m) ? 'Anthurium ' : m).trim().slice(0, 60), img: hid ? '' : String(x.coverThumb || x.thumb || ((x.media || [])[0] || {}).thumb || ((x.media || [])[0] || {}).url || '').slice(0, 500), hid }; } } catch (e) {} }
    const nm = ext && (ext.name || ext.n) || ''; return (code || nm) ? { id: null, code: String(code || ''), name: String(nm).slice(0, 60), img: String(ext && ext.img || '').slice(0, 500) } : null; };
  const mom = await one(p.momId || p.parentId, p.momCode || p.parentCode, p.momExt), dad = kind === 'pup' ? null : await one(p.dadId, p.dadCode, p.dadExt);
  return (mom || dad) ? { kind, mom, dad } : null; }
(async () => { const L = (await db.collection('lives/' + id + '/lots').get()).docs; let n = 0, w = 0;
  for (const d of L) { const l = d.data(); if (!['ok', 'wait', 'pending', 'live'].includes(l.status)) continue; n++;
    const ps = await db.doc(`shops/${l.shop}/plants/${l.pid}`).get(); if (!ps.exists) continue; const lin = await lotLin(ps.data(), l.shop);
    if (!lin) continue; w++; if (w <= 8) console.log('LIN', l.code, lin.kind, '♀', lin.mom && (lin.mom.name || lin.mom.code), lin.mom && (lin.mom.img ? 'img' : lin.mom.hid ? 'hidden' : 'noimg'), '♂', lin.dad && (lin.dad.name || lin.dad.code));
    if (MODE === 'apply') await d.ref.update({ lin }); }
  console.log('LOTS', n, 'withLin', w, MODE); })().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
