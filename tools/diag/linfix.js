// 補拍賣會拍品的父母本照片（lin 快照）：外部親本照片在 ext.media、同批實生苗借用兄弟株的親本照片、自己賣場隱藏的親本照片也顯示。
// IMG_PATHS="天數|dry" 或 "天數|apply"（只寫 lives/*/lots 的 lin 欄位；輸出只有統計與公開編號）
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
const [D, MODE] = (process.env.IMG_PATHS || '75|dry').split('|'); const since = Date.now() - (+D || 75) * 864e5;
const ms = v => (v && v.toMillis) ? v.toMillis() : (+v || 0);
const extImg1 = ext => { if (!ext) return ''; if (ext.img) return ext.img; const m = (ext.media || []).find(x => x && (x.thumb || x.poster || (x.type !== 'video' && x.url))); return m ? (m.thumb || m.poster || m.url || '') : ''; };
async function lotLin(p, shop) {
  const kind = p.kind || 'mother';
  const cover = x => String(x.coverThumb || x.thumb || ((x.media || [])[0] || {}).thumb || ((x.media || [])[0] || {}).poster || ((x.media || [])[0] || {}).url || '').slice(0, 500);
  // 外部親本這株沒附照片 → 找同一個賣場、寫了同一個親本名稱的其他植物（例如同一批實生苗只在第一株放了親本照片）
  const sib = async (nm, code) => { if (!nm && !code) return ''; for (const f of ['momExt', 'dadExt']) for (const [k, v] of [['name', nm], ['code', code]]) { if (!v) continue;
      try { const q = await db.collection(`shops/${shop}/plants`).where(f + '.' + k, '==', v).limit(25).get(); for (const d of q.docs) { const im = extImg1(d.data()[f]); if (im) return im; } } catch (e) {} } return ''; };
  const one = async (id, code, ext) => {
    if (id) { let sh = shop; try { const o = await db.doc('owners/' + id).get(); if (o.exists && o.data().shop) sh = o.data().shop; } catch (e) {}
      try { const d = await db.doc(`shops/${sh}/plants/${id}`).get(); if (d.exists) { const x = d.data(), hid = !!(x.hidden || x.private || x.purgeAt);
          // 隱藏／私藏的親本：不給連結；同一個賣家自己的親本照片照樣顯示（賣家放了就是想讓買家看到）
          return { id: hid ? null : id, code: String(x.code || code || ''), name: String(x.cultivar || x.species || '').replace(/^(Anthurium\s+)+(?=\S)/i, m => /^anthurium\s+anthurium/i.test(m) ? 'Anthurium ' : m).trim().slice(0, 60), img: hid && sh !== shop ? '' : cover(x), hid }; } } catch (e) {} }
    const nm = ext && (ext.name || ext.n) || ''; let im = extImg1(ext); if (!im && ext) im = await sib(nm, ext.code || code);
    return (code || nm || im) ? { id: null, code: String(code || ''), name: String(nm).slice(0, 60), img: String(im).slice(0, 500) } : null; };
  const mom = await one(p.momId || p.parentId, p.momCode || p.parentCode, p.momExt), dad = kind === 'pup' ? null : await one(p.dadId, p.dadCode, p.dadExt);
  return (mom || dad) ? { kind, mom, dad } : null;
}
(async () => { const lives = (await db.collection('lives').get()).docs.filter(d => ms(d.data().startAt) >= since);
  for (const lv of lives) { const L = (await db.collection('lives/' + lv.id + '/lots').get()).docs; let n = 0, img = 0, sides = 0, w = 0;
    for (const d of L) { const l = d.data(); if (!['ok', 'wait', 'pending', 'live', 'sold', 'pass', 'skip'].includes(l.status)) continue; n++;
      const ps = await db.doc(`shops/${l.shop}/plants/${l.pid}`).get(); if (!ps.exists) continue; const lin = await lotLin(ps.data(), l.shop); if (!lin) continue;
      for (const k of ['mom', 'dad']) if (lin[k]) { sides++; if (lin[k].img) img++; }
      if (MODE === 'apply') { await d.ref.update({ lin }); w++; } }
    console.log('LIVE', lv.id, (lv.data().title || '').slice(0, 16), 'lots', n, 'parents', sides, 'withPhoto', img, MODE === 'apply' ? 'written ' + w : 'dry'); }
})().catch(e => console.log('ERR', e.message)).finally(() => { process.exitCode = 0; });
