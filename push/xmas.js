// 聖誕交換禮物（限時玩法）
//  - xg/main：活動設定（phase reg → matched → done；regEnd、matchAt、shipBy、min、feat 精選禮物）
//  - xgE/{uid}：會員登錄（管理員審核 status ok/no）
//  - 配對（matchAt 到了、或管理員把 matchNow 設 true）：只配「已通過＋收件資料完整」的登錄，隨機排成一圈，每個人寄給下一個人
//    xgPair/{寄件人}＝{to, from}（誰都讀不到）；xgOut/{寄件人}＝對方收件資料（看不到是誰）；xgIn/{收件人}＝包裹狀態
//  - 寄件人按「我已寄出」→ 通知收件人；收件人按「收件完成」→ 伺服器才把「是誰、送了什麼」填進 xgIn，並告訴寄件人對方是誰
const crypto = require('crypto');
module.exports = ctx => {
  const { db, push, displayName, logger, onDocumentWritten, onSchedule } = ctx;
  const X = {};
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const newTid = () => crypto.randomBytes(12).toString('hex');
  const FV = () => require('firebase-admin').firestore.FieldValue;
  const shipOK = s => !!(s && s.name && s.phone && s.k && s.place);
  const md = t => { const d = new Date((+t || 0) + 8 * 3600e3); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); };
  async function admins() { try { const a = await db.doc('site/admins').get(); const x = a.exists ? a.data().uids : null; return Array.isArray(x) ? x : Object.keys(x || {}); } catch (e) { return []; } }
  async function avatarOf(uid) { try { const p = await db.doc('profiles/' + uid).get(); return p.exists ? String(p.data().avatarUrl || p.data().photo || '').slice(0, 500) : ''; } catch (e) { return ''; } }
  async function counts() {
    const s = await db.collection('xgE').get(); let nOk = 0, nPend = 0, nAll = 0, nCfm = 0, nNo = 0;
    s.forEach(d => { nAll++; const x = d.data(), st = x.status || 'pending'; if (st === 'ok') { nOk++; if (x.cfm === true) nCfm++; else if (x.cfm === false) nNo++; } else if (st === 'pending') nPend++; });
    await db.doc('xg/main').set({ nOk, nPend, nAll, nCfm, nNo }, { merge: true });
  }
  // 排配對：E＝參加的人；fixList＝依序套用的指定（前面的優先）；回傳 {to, from}
  function pairUp(E, fixList) {
    const L = shuffle(E.slice()), n = L.length, by = {}; L.forEach(e => { by[e.uid] = e; });
    const to = {}, used = new Set();
    for (const fix of fixList) for (const [a, b] of Object.entries(fix || {})) if (by[a] && by[b] && a !== b && !used.has(b) && !to[a]) { to[a] = b; used.add(b); }
    const S0 = L.map(e => e.uid).filter(u => !to[u]), R0 = L.map(e => e.uid).filter(u => !used.has(u));
    let ok2 = false;
    for (let t = 0; t < 2000 && !ok2; t++) { const R = shuffle(R0.slice()); if (S0.every((u, i) => u !== R[i])) { S0.forEach((u, i) => { to[u] = R[i]; }); ok2 = true; } }
    if (!ok2) { logger.warn('xmas pairUp: fixed pairs infeasible, fallback ring'); Object.keys(to).forEach(k => delete to[k]); L.forEach((e, k) => { to[e.uid] = L[(k + 1) % n].uid; }); }
    const from = {}; Object.entries(to).forEach(([a, b]) => { from[b] = a; }); return { to, from, L, by };
  }
  // 預覽配對：只有管理員看得到（xgDraft/main），會員只會收到「請確認能如期寄出」
  async function draft() {
    const ref = db.doc('xg/main'), cfg = (await ref.get()).data() || {};
    if (cfg.phase !== 'reg') { await ref.update({ draftNow: false }); return; }
    const E = (await db.collection('xgE').where('status', '==', 'ok').get()).docs.map(d => ({ uid: d.id, ...d.data() })).filter(e => shipOK(e.ship) && e.cfm !== false);
    if (E.length < 2) { await ref.update({ draftNow: false, matchFailWhy: '符合資格的登錄不到 2 份' }); return; }
    let fix = {}; try { const f = await db.doc('xgFix/main').get(); fix = (f.exists && f.data().pairs) || {}; } catch (e) {}
    const { to } = pairUp(E, [fix]), now = Date.now();
    await db.doc('xgDraft/main').set({ pairs: to, at: now, n: E.length });
    const first = !cfg.cfmOpen;
    await ref.update({ draftNow: false, cfmOpen: true, cfmAt: cfg.cfmAt || now, draftAt: now });
    if (first) for (const e of E) if (e.cfm == null) { try { await push(e.uid, '🎄 交換禮物：請確認能如期寄出', '打開 VEIN 按「確認」，' + md(cfg.shipBy) + ' 前寄出，沒確認的會被移出配對', '/#/xmas', 'xmas-c'); } catch (x) {} }
    logger.info('xmas draft', { n: E.length });
  }
  async function match(why) {
    const ref = db.doc('xg/main');
    const ok = await db.runTransaction(async tx => { const c = await tx.get(ref); if (!c.exists) return false; const d = c.data(); if (d.phase !== 'reg' || d.matching) return false; tx.update(ref, { matching: Date.now() }); return true; });
    if (!ok) return;
    try {
      const cfg = (await ref.get()).data();
      // 開了「確認寄出」：只配按了確認的人；沒確認、不參加的移出，他們的對象重新配
      const E = (await db.collection('xgE').where('status', '==', 'ok').get()).docs.map(d => ({ uid: d.id, ...d.data() })).filter(e => shipOK(e.ship) && (cfg.cfmOpen ? e.cfm === true : true));
      if (E.length < 2) { await ref.update({ matching: null, matchNow: false, matchFail: Date.now(), matchFailWhy: '符合資格的登錄不到 2 份' }); logger.warn('xmas match: not enough', { n: E.length }); return; }
      // 管理員指定（xgFix）最優先，其次沿用預覽配對裡雙方都確認的組合，其餘重新隨機
      let fix = {}, dr = {}; try { const f = await db.doc('xgFix/main').get(); fix = (f.exists && f.data().pairs) || {}; } catch (e) {}
      try { const f = await db.doc('xgDraft/main').get(); dr = (f.exists && f.data().pairs) || {}; } catch (e) {}
      const { to, from, L, by } = pairUp(E, [fix, dr]), n = L.length, now = Date.now();
      for (let i = 0; i < n; i += 120) {
        const b = db.batch();
        for (let k = i; k < Math.min(n, i + 120); k++) {
          const s = L[k], r = by[to[s.uid]], f = by[from[s.uid]];
          const tid = newTid();
          b.set(db.doc('xgPair/' + s.uid), { to: r.uid, from: f.uid, at: now, chat: tid });
          b.set(db.doc('xgOut/' + s.uid), { ship: r.ship, gift: s.name, giftImg: s.img || '', shipBy: cfg.shipBy || 0, trk: '', at: now, chat: tid });
          b.set(db.doc('xgIn/' + r.uid), { at: now, chat: tid });
          b.set(db.doc('xgChatMeta/' + tid), { s: s.uid, r: r.uid, at: now });
        }
        await b.commit();
      }
      // 開了確認卻沒確認的：取消報名（退出的人保持退出）
      const okAll = (await db.collection('xgE').where('status', '==', 'ok').get()).size;
      if (cfg.cfmOpen) { const all = await db.collection('xgE').where('status', '==', 'ok').get(); for (const x of all.docs) if (x.data().cfm == null) await x.ref.update({ status: 'no', cancel: true, why: '配對前沒有確認能如期寄出，交換禮物報名已取消' }).catch(() => {}); }
      await ref.update({ phase: 'matched', matching: null, matchedAt: now, nPair: n, nShip: 0, nRcv: 0, matchNow: false, cfmOpen: false, nOut: okAll - n });
      for (const e of L) { try { await push(e.uid, '🎄 交換禮物配對完成！', '快去看要寄給誰，' + md(cfg.shipBy) + ' 前寄出', '/#/xmas', 'xmas-m'); } catch (x) {} }
      logger.info('xmas matched', { n });
    } catch (e) { logger.warn('xmas match', e.message); await ref.update({ matching: null }).catch(() => {}); }
  }
  async function sysMsg(tid, text) { if (!tid) return; await db.collection('xgChat/' + tid + '/m').add({ by: 'sys', text, at: Date.now() }); }
  async function shipChanged(uid, ship) {
    const cfg = (await db.doc('xg/main').get()).data() || {}; if (cfg.phase !== 'matched' || !shipOK(ship)) return;
    const pr = await db.collection('xgPair').where('to', '==', uid).limit(1).get(); if (pr.empty) return;
    const sender = pr.docs[0].id, oRef = db.doc('xgOut/' + sender), o = (await oRef.get()).data() || {};
    if (JSON.stringify(o.ship || {}) === JSON.stringify(ship)) return;
    await oRef.update({ ship, shipUpd: Date.now() });
    await sysMsg(o.chat, '📮 對方更新了收件資料' + (o.shipAt ? '（你已經寄出了，如果要改寄請在這裡跟對方說）' : '，寄出前請看最新的資料'));
    await push(sender, '📮 神秘對象更新了收件資料', o.shipAt ? '你已寄出，如需處理請到聊天室聯絡對方' : '寄出前請看最新的收件資料', '/#/xmas', 'xmas-s');
  }
  // 配對後補開聊天室（已配對但還沒有聊天室的組合）；並請收件人重新確認一次收件資料
  async function chatInit(d) {
    const P = await db.collection('xgPair').get(); let n = 0;
    for (const p of P.docs) { const x = p.data(); if (x.chat) continue; const tid = newTid(), now = Date.now(); const b = db.batch();
      b.update(p.ref, { chat: tid }); b.set(db.doc('xgOut/' + p.id), { chat: tid }, { merge: true }); b.set(db.doc('xgIn/' + x.to), { chat: tid }, { merge: true }); b.set(db.doc('xgChatMeta/' + tid), { s: p.id, r: x.to, at: now }); await b.commit(); n++; }
    const now = Date.now(); await db.doc('xg/main').update({ chatInit: now, shipCk: d.shipCk || now });
    for (const p of P.docs) { const r = p.data().to; try { const i = (await db.doc('xgIn/' + r).get()).data() || {}; if (!i.rcvAt) await push(r, '📮 交換禮物：請再確認一次收件資料', '名字、電話、門市有錯現在就能改；也可以在聊天室跟神秘對象說話', '/#/xmas', 'xmas-k'); } catch (e) {} }
    logger.info('xmas chatInit', { n });
  }
  // 聊天室新訊息 → 通知另一方（不透露是誰）
  X.xmasChat = onDocumentWritten('xgChat/{tid}/m/{mid}', async ev => {
    const b = ev.data?.before?.data(), a = ev.data?.after?.data(); if (b || !a || a.by === 'sys') return;
    const tid = ev.params.tid, m = (await db.doc('xgChatMeta/' + tid).get()).data(); if (!m) return;
    const to = a.by === 's' ? m.r : m.s;
    await db.doc('xgChat/' + tid).set({ lastAt: a.at || Date.now(), lastBy: a.by, n: FV().increment(1) }, { merge: true });
    const who = a.by === 's' ? '要送你禮物的神秘對象' : '你要送禮的神秘對象';
    await push(to, '💬 ' + who + '傳訊息給你', String(a.text || '').slice(0, 60), '/#/xmas', 'xmas-chat-' + tid.slice(0, 6));
  });
  // 登錄有變：通知、更新數量、新的登錄通知管理員
  X.xmasEntry = onDocumentWritten('xgE/{uid}', async ev => {
    const b = ev.data?.before?.data(), a = ev.data?.after?.data(), uid = ev.params.uid;
    try { await counts(); } catch (e) { logger.warn('xmas counts', e.message); }
    if (!a) return;
    if (b?.status !== a.status) {
      if (a.status === 'ok') await push(uid, '🎁 交換禮物報名成功', '管理員已確認你的「' + String(a.name || '').slice(0, 20) + '」，打開 VEIN 確認能如期寄出', '/#/xmas', 'xmas-e');
      else if (a.status === 'no' && a.cancel) await push(uid, '交換禮物報名已取消', String(a.why || '').slice(0, 80), '/#/xmas', 'xmas-e');
      else if (a.status === 'no') await push(uid, '交換禮物沒有通過', String(a.why || '可以修改或換一株再送出').slice(0, 80), '/#/xmas', 'xmas-e');
    }
    // 配對後改收件資料 → 同步給寄件人、通知他、在聊天室留一句
    if (b && JSON.stringify(b.ship || {}) !== JSON.stringify(a.ship || {})) await shipChanged(uid, a.ship).catch(e => logger.warn('xmas ship sync', e.message));
    if (a.status === 'pending' && (!b || b.status !== 'pending' || b.upd !== a.upd && b.name !== a.name)) { for (const u of await admins()) { try { await push(u, '🎁 交換禮物有新登錄', String(a.name || '').slice(0, 30) + '・NT$ ' + (+a.val || 0).toLocaleString('zh-TW'), '/#admin/xmas', 'xmas-adm'); } catch (e) {} } }
  });
  // 管理員按「現在配對」
  X.xmasCfg = onDocumentWritten('xg/main', async ev => { const a = ev.data?.after?.data(), b = ev.data?.before?.data();
    if (a && a.draftNow && !b?.draftNow && a.phase === 'reg') await draft();
    if (a && a.matchNow && !b?.matchNow && a.phase === 'reg') await match('admin'); });
  // 寄件人按「我已寄出」→ 告訴收件人
  X.xmasOut = onDocumentWritten('xgOut/{uid}', async ev => {
    const b = ev.data?.before?.data(), a = ev.data?.after?.data(); if (!a || !a.shipAt) return; if (b?.shipAt && b.trk === a.trk) return;
    const p = await db.doc('xgPair/' + ev.params.uid).get(); if (!p.exists) return; const to = p.data().to;
    await db.doc('xgIn/' + to).set({ shipAt: a.shipAt, trk: String(a.trk || '').slice(0, 40) }, { merge: true });
    if (!b?.shipAt) { await push(to, '🎁 有人寄了交換禮物給你！', '包裹在路上，收到後按「收件完成」就會揭曉是誰送的', '/#/xmas', 'xmas-i'); await db.doc('xg/main').update({ nShip: require('firebase-admin').firestore.FieldValue.increment(1) }).catch(() => {}); }
  });
  // 收件人按「收件完成」→ 翻牌資料
  X.xmasIn = onDocumentWritten('xgIn/{uid}', async ev => {
    const b = ev.data?.before?.data(), a = ev.data?.after?.data(), uid = ev.params.uid; if (!a || !a.rcvAt || a.from || b?.rcvAt) return;
    const pairs = await db.collection('xgPair').where('to', '==', uid).limit(1).get(); if (pairs.empty) return; const sender = pairs.docs[0].id;
    const e = (await db.doc('xgE/' + sender).get()).data() || {};
    const from = { uid: sender, name: await displayName(sender), av: await avatarOf(sender) };
    await db.doc('xgIn/' + uid).update({ from, gift: { name: e.name || '', img: e.img || '', val: +e.val || 0, note: e.note || '' } });
    await db.doc('xgOut/' + sender).update({ to: { uid, name: await displayName(uid), av: await avatarOf(uid) }, rcvAt: a.rcvAt });
    await db.doc('xg/main').update({ nRcv: require('firebase-admin').firestore.FieldValue.increment(1) }).catch(() => {});
    await push(sender, '🎉 你的交換禮物送達了！', '對方按了收件完成，快來看你的神秘對象是誰', '/#/xmas', 'xmas-o');
  });
  // 每 15 分鐘：時間到自動配對；寄出期限前一天提醒還沒寄的人
  X.xmasSweep = onSchedule({ schedule: 'every 5 minutes', timeZone: 'Asia/Taipei' }, async () => {
    const c = await db.doc('xg/main').get(); if (!c.exists) return; const d = c.data(), now = Date.now();
    if (d.phase === 'reg' && d.matchAt && now >= d.matchAt) await match('auto');
    // 確認期間提醒還沒按「確認寄出」的人：平常每 3 小時；配對前最後 1 小時每 10 分鐘
    const lastHr = d.matchAt && d.matchAt - now <= 3600e3, gap = lastHr ? 10 * 60e3 : 3 * 3600e3;
    if (d.phase === 'reg' && d.cfmOpen && now - (d.cfmNudge || d.cfmAt || 0) >= gap - 60e3 && (!d.matchAt || now < d.matchAt)) {
      await db.doc('xg/main').update({ cfmNudge: now });
      const mins = d.matchAt ? Math.max(1, Math.round((d.matchAt - now) / 60e3)) : 0;
      const t = lastHr ? '🚨 最後 ' + mins + ' 分鐘！交換禮物還沒確認' : '⏰ 交換禮物還沒確認寄出';
      const body = lastHr ? '沒有確認的話，就會被取消交換禮物報名。打開 VEIN 按「確認」' : '再 ' + Math.max(1, Math.round(mins / 60)) + ' 小時就配對，沒確認的不會配到對象，打開 VEIN 按「確認」';
      const E = await db.collection('xgE').where('status', '==', 'ok').get(); let n = 0;
      for (const e of E.docs) if (e.data().cfm == null) { n++; try { await push(e.id, t, body, '/#/xmas', 'xmas-c'); } catch (x) {} }
      logger.info('xmas cfm nudge', { n, lastHr });
    }
    if (d.phase === 'matched' && !d.chatInit) await chatInit(d);
    if (d.phase === 'matched' && d.shipBy && !d.remind1 && now >= d.shipBy - 864e5) {
      await db.doc('xg/main').update({ remind1: now });
      const s = await db.collection('xgOut').get();
      for (const o of s.docs) if (!o.data().shipAt) { try { await push(o.id, '⏰ 交換禮物快到寄出期限', '請在 ' + md(d.shipBy) + ' 前寄出你的禮物', '/#/xmas', 'xmas-r'); } catch (e) {} }
    }
  });
  return X;
};
