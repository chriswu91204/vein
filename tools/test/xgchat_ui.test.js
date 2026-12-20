// 交換禮物：匿名聊天室＋重新確認／修改收件資料（畫面）
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const now = Date.now(), ship = n => ({ name: n, phone: '0912-345-678', k: 'store', place: '7-11 鑫忠孝門市 / 123456' });
const base = (o = {}) => ({ 'xg/main': { on: true, phase: 'matched', regEnd: now - 5 * 864e5, matchAt: now - 864e5, shipBy: now + 3 * 864e5, min: 500, nOk: 21, shipCk: 100, chatInit: 100 },
  'xgE/U2': { uid: 'U2', status: 'ok', name: 'Red Queen F2', val: 1200, img: '', ship: ship('王小眀'), cfm: true },
  'xgOut/U2': { ship: ship('林小姐'), gift: 'Red Queen F2', shipBy: now + 3 * 864e5, trk: '', at: now - 864e5, chat: 'T1', shipUpd: now - 3600e3 },
  'xgIn/U2': { at: now - 864e5, chat: 'T2' },
  'xgChat/T2': { lastAt: now - 60e3, lastBy: 's', n: 1 }, 'xgChat/T2/m/a': { by: 's', text: '你好！我明天會寄出 🎄', at: now - 60e3 },
  'xgChat/T1': { lastAt: now - 7200e3, lastBy: 's', n: 1 }, 'xgChat/T1/m/a': { by: 's', text: '寄出前想確認一下門市', at: now - 7200e3 }, 'xgChat/T1/m/b': { by: 'sys', text: '📮 對方更新了收件資料，寄出前請看最新的資料', at: now - 3600e3 }, ...o });
(async () => { const b = await chromium.launch();
  const open = async (docs, opt = {}) => { const ctx = opt.ctx || await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    if (!opt.ctx) { await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: opt.me || 'U2', admin: !!opt.admin, names: { U2: '王小明', U3: '林小姐', U4: '陳先生' }, docs });
      await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); }); }
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/' + (opt.hash || '#/raffle')); await p.waitForTimeout(3500); return p; };
  // 1. 一進網站：跳出「再確認一次收件資料」
  let p = await open(base(), { hash: '#/' });
  ok(await p.locator('.xmc').isVisible() && /再確認一次收件資料/.test(await p.locator('.xmc').innerText()), '一進網站就跳出「📮 再確認一次收件資料」');
  ok(await p.locator('.xmc-sf input').first().inputValue() === '王小眀', '表單帶入原本的資料（可以直接改）');
  await p.screenshot({ path: path.join(OUT, 'xgc_01_recheck.png') });
  await p.locator('.xmc-sf input').first().fill(''); await p.locator('.xmc .xm-go').click(); await p.waitForTimeout(300);
  ok(/四個欄位/.test(await p.locator('.xmc-err').innerText()), '名字清空 → 擋下來');
  await p.locator('.xmc-sf input').first().fill('王小明'); await p.locator('.xmc .xm-go').click(); await p.waitForTimeout(700);
  const e1 = await p.evaluate(() => __fdb.get('xgE/U2')); ok(e1.ship.name === '王小明' && e1.shipCk === 100, '改好名字＋確認 → 存檔 shipCk=100');
  ok(!(await p.locator('.xmc').count()), '彈窗關掉'); await p.evaluate(() => { location.hash = '#/store'; }); await p.waitForTimeout(600); await p.evaluate(() => { location.hash = '#/'; }); await p.waitForTimeout(1800);
  ok(!(await p.locator('.xmc').count()), '確認過就不再跳'); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 1b. 稍後再說：這次不跳，下次進來還會跳
  p = await open(base(), { hash: '#/' }); await p.locator('.xmc-later').click(); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(3500);
  ok(!(await p.locator('.xmc').count()), '按「稍後再說」→ 同一次瀏覽不再跳'); const ctx2 = p.context(); const p2 = await ctx2.newPage(); await p2.goto('http://localhost:8767/#/'); await p2.waitForTimeout(3500);
  ok(await p2.locator('.xmc').isVisible(), '新開一次網站 → 還是會再問（一定要確認）'); await ctx2.close();
  // 1c. 已收件：不再問
  p = await open(base({ 'xgIn/U2': { at: 1, chat: 'T2', rcvAt: now, from: { uid: 'U4', name: '陳先生' }, gift: { name: 'Crystal', val: 800 } } }), { hash: '#/' });
  ok(!(await p.locator('.xmc').count()), '已經收到禮物的人：不會再問'); await p.context().close();
  // 2. 交換禮物頁：聊天按鈕、未讀、我的收件資料
  p = await open(base({ 'xgE/U2': { ...base()['xgE/U2'], shipCk: 100 } }));
  const btns = await p.locator('.xm-cbtn').allInnerTexts(); ok(btns.length === 2, '兩個聊天室：跟收禮的人、跟送禮的人 → ' + btns.map(x => x.split('\n')[0]).join(' / '));
  ok(await p.locator('.xm-cbtn.new').count() === 1 && /送禮/.test(await p.locator('.xm-cbtn.new').innerText()), '送禮的人傳了訊息 → 顯示 NEW');
  ok(/對方.*更新過/.test(await p.locator('.xm-upd').innerText()), '寄件那邊：顯示「對方更新過收件資料」');
  ok(/王小眀|王小明/.test(await p.locator('.xm-me2').innerText()) && await p.locator('.xm-me2 button', { hasText: '修改' }).isVisible(), '收禮那邊：看得到我的收件資料＋修改按鈕');
  await p.locator('.xm-in').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, 'xgc_02_page.png') });
  // 3. 打開送禮的聊天室
  const cdp = await p.context().newCDPSession(p); const frames = []; cdp.on('Page.screencastFrame', async f => { frames.push({ d: f.data, t: f.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
  await p.waitForTimeout(800); await p.locator('.xm-cbtn.new').click(); await p.waitForTimeout(900);
  const chatT = await p.locator('.xgc').innerText(); ok(/送你禮物的神秘對象/.test(chatT) && /明天會寄出/.test(chatT), '聊天室：標題是「送你禮物的神秘對象」，看得到訊息');
  ok(!/陳先生|U4/.test(chatT), '看不到對方名字');
  await p.locator('.xgc textarea').fill('謝謝！我的名字剛剛改好了'); await p.waitForTimeout(400); await p.locator('.xgc-send').click(); await p.waitForTimeout(700);
  const ms = await p.evaluate(() => [...__fdb.store.entries()].filter(([k]) => k.startsWith('xgChat/T2/m/')).map(([, v]) => v));
  const mine = ms.find(m => /名字剛剛改好/.test(m.text)); ok(mine && mine.by === 'r' && Object.keys(mine).sort().join() === 'at,by,text', '送出的訊息只有 by/text/at（沒有我是誰）');
  ok(await p.locator('.xgc-m.me').count() === 1 && await p.locator('.xgc-m.me').innerText().then(t => /名字剛剛改好/.test(t)), '我的訊息靠右（螢光綠）');
  await p.locator('.xgc-q button').nth(1).click(); await p.waitForTimeout(600); ok(await p.locator('.xgc-m.me').count() === 2, '快速訊息一點就送');
  await p.locator('.xgc textarea').fill('  '); ok(await p.locator('.xgc-send').isDisabled(), '空白不能送');
  await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, 'xgc_03_chat.png') });
  await p.goBack(); await p.waitForTimeout(700); ok(!(await p.locator('.xgc').count()) && /#\/raffle/.test(p.url()), '返回鍵：只關聊天室（一步）');
  ok(!(await p.locator('.xm-cbtn.new').count()), '看過了 → NEW 消失');
  // 4. 修改收件資料（配對後）
  await p.locator('.xm-me2 button', { hasText: '修改' }).click(); await p.waitForTimeout(500);
  await p.locator('dialog .xm-f input').nth(2).fill('7-11 新門市 / 654321'); await p.locator('dialog button', { hasText: '儲存' }).click(); await p.waitForTimeout(700);
  const e2 = await p.evaluate(() => __fdb.get('xgE/U2')); ok(e2.ship.place === '7-11 新門市 / 654321', '配對後也能改收件資料（門市）');
  await p.waitForTimeout(400);
  // 5. 跟收禮的人聊天（我是寄件人）
  await p.locator('.xm-cbtn', { hasText: '收禮' }).click(); await p.waitForTimeout(800);
  const t2 = await p.locator('.xgc').innerText(); ok(/收禮的神秘對象/.test(t2) && /對方更新了收件資料/.test(t2), '寄件聊天室：系統訊息「對方更新了收件資料」');
  ok(!/林小姐/.test(await p.locator('.xgc-h').innerText()), '標題不顯示收件人名字（收件資料裡才有）');
  await p.waitForTimeout(500); await p.locator('.xgc-x').click(); await p.waitForTimeout(500); ok(!(await p.locator('.xgc').count()), '‹ 關閉聊天室');
  await cdp.send('Page.stopScreencast'); fs.writeFileSync(path.join(OUT, 'xgc_frames.json'), JSON.stringify(frames));
  ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 6. 揭曉後：聊天室顯示名字
  p = await open(base({ 'xgE/U2': { ...base()['xgE/U2'], shipCk: 100 }, 'xgIn/U2': { at: 1, chat: 'T2', rcvAt: now, from: { uid: 'U4', name: '陳先生' }, gift: { name: 'Crystal', val: 800 } } }));
  await p.locator('.xm-cbtn', { hasText: '送禮' }).click(); await p.waitForTimeout(700); ok(/陳先生/.test(await p.locator('.xgc-h').innerText()), '收件完成揭曉後，聊天室才顯示名字'); await p.context().close();
  // 7. 管理員：配對表可以看聊天紀錄
  const ad = base({ 'xgPair/U2': { to: 'U3', from: 'U4', chat: 'T1' }, 'xgE/U3': { uid: 'U3', status: 'ok', name: 'x', val: 800, ship: ship('林小姐') }, 'site/admins': { uids: ['U9'] } });
  p = await open(ad, { me: 'U9', admin: true, hash: '#admin/xmas' }); await p.click('dialog[open] .sd-seg button:has-text("配對")'); await p.waitForTimeout(1200);
  const cb = p.locator('button[aria-label="看聊天紀錄"]'); ok(await cb.count() >= 1, '管理員配對表：每組有 💬'); if (await cb.count()) { await cb.first().click(); await p.waitForTimeout(700);
    const at = await p.locator('.xgc').innerText(); ok(/寄出前想確認一下門市/.test(at) && !(await p.locator('.xgc textarea').count()), '管理員看得到全部對話（唯讀）'); await p.screenshot({ path: path.join(OUT, 'xgc_04_admin.png') }); }
  ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|'));
  console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
