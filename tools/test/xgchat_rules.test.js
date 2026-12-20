// 交換禮物聊天室＋改收件資料：Firestore 規則（本機模擬器）
// 跑法：cd /tmp/emu && NODE_PATH=/tmp/emu/node_modules ./node_modules/.bin/firebase emulators:exec --only firestore --project demo-vein "node <這個檔>"
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const fs = require('fs'), path = require('path'); let pass = 0, fail = 0;
const t = async (p, m) => { try { await p; pass++; console.log('✓', m); } catch (e) { fail++; console.log('✗', m, e.message.slice(0, 120)); } };
const ship = n => ({ name: n, phone: '0912', k: 'store', place: '7-11 ' + n });
(async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-vein', firestore: { rules: fs.readFileSync(path.join(__dirname, '../../firestore.rules'), 'utf8') } });
  await env.withSecurityRulesDisabled(async c => { const db = c.firestore();
    await db.doc('xg/main').set({ phase: 'matched', shipCk: 100 });
    await db.doc('xgE/A').set({ uid: 'A', status: 'ok', ship: ship('A'), name: 'g', val: 900 }); await db.doc('xgE/B').set({ uid: 'B', status: 'ok', ship: ship('B'), name: 'g', val: 900 });
    await db.doc('xgOut/A').set({ ship: ship('B'), chat: 'T1' }); await db.doc('xgIn/B').set({ at: 1, chat: 'T1' });
    await db.doc('xgOut/B').set({ ship: ship('C'), chat: 'T2' }); await db.doc('xgIn/A').set({ at: 1, chat: 'T3' });
    await db.doc('xgChat/T1/m/old').set({ by: 's', text: 'hi', at: 1 }); await db.doc('xgChatMeta/T1').set({ s: 'A', r: 'B' });
    await db.doc('site/bans').set({ uids: { BAN: { until: 0 } } }); await db.doc('xgOut/BAN').set({ chat: 'T9' }); });
  const as = u => env.authenticatedContext(u, { email: u + '@x.com', email_verified: true }).firestore();
  const A = as('A'), B = as('B'), C = as('C'), BAN = as('BAN'), OWN = env.authenticatedContext('O', { email: 'chriswu91204@gmail.com', email_verified: true }).firestore();
  const now = Date.now();
  await t(assertSucceeds(A.collection('xgChat/T1/m').add({ by: 's', text: '我明天寄', at: now })), '寄件人 A 可以在 T1 以「寄件人」身分發言');
  await t(assertSucceeds(B.collection('xgChat/T1/m').add({ by: 'r', text: '好', at: now })), '收件人 B 可以在 T1 以「收件人」身分發言');
  await t(assertFails(B.collection('xgChat/T1/m').add({ by: 's', text: '假冒', at: now })), 'B 不能假冒寄件人');
  await t(assertFails(A.collection('xgChat/T1/m').add({ by: 's', text: 'x', at: now, uid: 'A' })), '訊息不能夾帶其他欄位（例如 uid）');
  await t(assertFails(C.collection('xgChat/T1/m').add({ by: 'r', text: '偷講', at: now })), '不相干的 C 不能發言');
  await t(assertFails(C.collection('xgChat/T1/m').get()), '不相干的 C 讀不到聊天內容');
  await t(assertSucceeds(A.collection('xgChat/T1/m').orderBy('at').get()), 'A 讀得到 T1');
  await t(assertSucceeds(B.collection('xgChat/T1/m').orderBy('at').get()), 'B 讀得到 T1');
  await t(assertFails(A.collection('xgChat/T2/m').get()), 'A 讀不到別組（T2）');
  await t(assertSucceeds(A.collection('xgChat/T3/m').add({ by: 'r', text: '我是收件人', at: now })), 'A 在自己收禮的聊天室（T3）以收件人發言');
  await t(assertFails(A.collection('xgChat/T1/m').add({ by: 's', text: '', at: now })), '空白訊息不行');
  await t(assertFails(A.collection('xgChat/T1/m').add({ by: 's', text: 'x'.repeat(501), at: now })), '超過 500 字不行');
  await t(assertFails(A.collection('xgChat/T1/m').add({ by: 'sys', text: '假系統訊息', at: now })), '不能假造系統訊息');
  await t(assertFails(A.doc('xgChat/T1/m/old').update({ text: '改' })), '不能改別人的訊息');
  await t(assertFails(A.doc('xgChat/T1/m/old').delete()), '不能刪訊息');
  await t(assertFails(BAN.collection('xgChat/T9/m').add({ by: 's', text: 'x', at: now })), '停權的人不能發言');
  await t(assertFails(A.doc('xgChatMeta/T1').get()), '誰是誰（xgChatMeta）會員讀不到');
  await t(assertSucceeds(OWN.collection('xgChat/T1/m').get()), '管理員可以看聊天紀錄');
  await t(assertFails(A.doc('xgChat/T1').set({ lastAt: 1 })), '會員不能改聊天室狀態');
  await t(assertSucceeds(A.doc('xgChat/T1').get()), 'A 讀得到聊天室狀態（未讀紅點）');
  // 改收件資料（已配對）
  await t(assertSucceeds(B.doc('xgE/B').update({ ship: ship('B 正確名字'), upd: now, shipCk: 100 })), '配對後收件人可以改收件資料＋按確認');
  await t(assertFails(B.doc('xgE/B').update({ ship: { name: '', phone: '1', k: 'store', place: 'x' }, upd: now })), '收件人名字空白不行');
  await t(assertFails(B.doc('xgE/B').update({ ship: ship('x'), upd: now, val: 99999 })), '不能順便改其他欄位（價值）');
  await t(assertFails(B.doc('xgE/B').update({ ship: ship('x'), upd: now, shipCk: 'yes' })), 'shipCk 必須是數字');
  await t(assertFails(C.doc('xgE/B').update({ ship: ship('hack'), upd: now })), '別人不能改我的收件資料');
  await t(assertFails(B.doc('xgOut/A').get()), '收件人讀不到寄件人的 xgOut（看不到是誰）');
  await env.withSecurityRulesDisabled(async c => c.firestore().doc('xg/main').update({ phase: 'done' }));
  await t(assertFails(B.doc('xgE/B').update({ ship: ship('late'), upd: now })), '活動結束後不能再改');
  console.log('PASS', pass, 'FAIL', fail); await env.cleanup(); process.exit(fail ? 1 : 0); })().catch(e => { console.log('ERR', e); process.exit(1); });
