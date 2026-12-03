// 法律與隱私 20 項：政策頁、Cookie 提示、登入同意、隱私與資料設定、刪除申請、無障礙（本機 Playwright + fakefb）
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
const names = { S1: 'SlowLeaf', U2: '王小明', AD: '站長' };
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'site/verified': { uids: { S1: true } }, 'site/config': { line: '@vein' },
  'shops/S1/plants/P1': { code: 'AN-SWL-00001', species: 'Anthurium warocqueanum', kind: 'seedling', status: 'available', price: 1200, createdAt: iso(now - 1e7), listedAt: now - 1e7, photoCount: 0 } };
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
async function open(b, me, admin, hash, keepCk) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([d, k]) => { window.__SEED = d; if (k) try { localStorage.setItem('vein.ck', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, [{ me, admin, names, docs }, keepCk]);
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.W = t => p.waitForTimeout(t);
  await p.goto('http://localhost:8767/' + hash); await p.W(3200); return p;
}
const txt = p => p.evaluate(() => document.body.innerText);
(async () => { const b = await chromium.launch();
  // 1. 未登入：Cookie 提示、頁尾、政策頁
  let p = await open(b, null, false, '#/');
  ok(await p.locator('.vck-bar').isVisible(), 'Cookie 提示出現');
  await p.screenshot({ path: path.join(OUT, 'legal_01_cookie.png') });
  await p.click('.vck-bar button'); await p.W(300); ok(!(await p.locator('.vck-bar').count()), '按「知道了」→ 消失');
  await p.reload(); await p.W(2500); ok(!(await p.locator('.vck-bar').count()), '重新整理後不再出現');
  const fl = await p.$$eval('footer .legal-l a', a => a.map(x => x.getAttribute('href'))); ok(['#/rules/terms', '#/rules/privacy', '#/rules/refund', '#/rules/cookie', '#/rules/credits'].every(h => fl.includes(h)), '頁尾有 5 個政策連結');
  ok(/個人非營利經營/.test(await p.locator('footer .legal').innerText()), '頁尾寫上營運者資訊（個人非營利）');
  await p.evaluate(() => document.querySelector('footer').scrollIntoView()); await p.W(300); await p.screenshot({ path: path.join(OUT, 'legal_02_footer.png') });
  const want = { terms: ['服務條款', '非營利', '沒有成立公司', '不經手任何交易款項', '13 歲'], privacy: ['隱私權政策', '不賣資料', 'Firebase', '30 天', '去識別化', '未滿 18 歲'], refund: ['退款政策', '不經手金流', '買賣雙方', '平台不負代償'], cookie: ['Cookie', '不使用 Google Analytics'], credits: ['授權', 'Open Font License', 'MIT'] };
  for (const [k, w] of Object.entries(want)) { await p.goto('http://localhost:8767/#/rules/' + k); await p.W(700); const t = await txt(p); ok(w.every(x => t.includes(x)), `#/rules/${k} 內容齊全`); ok(!/chriswu|gmail\.com/i.test(t), `#/rules/${k} 沒有私人 Email`); await p.screenshot({ path: path.join(OUT, `legal_10_${k}.png`), fullPage: true }); }
  await p.goto('http://localhost:8767/#/privacy'); await p.W(700); ok((await p.evaluate(() => location.hash)) === '#/rules/privacy', '#/privacy 轉到 #/rules/privacy');
  await p.goto('http://localhost:8767/#/rules'); await p.W(700); let t = await txt(p); ok(!/紀錄不能修改或刪除/.test(t) && /一經登錄不會變更/.test(t), '交易保障：移除不實說法');
  await p.goto('http://localhost:8767/#/about'); await p.W(900); t = await txt(p); ok(!/紀錄不能事後改/.test(t) && /轉手就鎖定/.test(t), '關於：移除不實說法');
  await p.screenshot({ path: path.join(OUT, 'legal_03_about.png') });
  // 2. 登入同意勾選
  await p.goto('http://localhost:8767/#/'); await p.W(800); await p.evaluate(() => window.__vein?.openLogin ? __vein.openLogin() : document.querySelector('#tabMe').click()); await p.W(600);
  const lgBtn = p.locator('dialog[open] button.btn.pri'); ok(await lgBtn.isDisabled(), '登入：沒勾同意 → Google 登入按鈕不能按');
  ok(/年滿 18 歲/.test(await p.locator('dialog[open] .lg-ag').innerText()), '登入：同意文字含年齡');
  await p.screenshot({ path: path.join(OUT, 'legal_04_login.png') });
  await p.click('dialog[open] #lgAgree'); ok(!(await lgBtn.isDisabled()), '勾選後可以登入');
  await lgBtn.click(); await p.W(200); ok(await p.evaluate(() => !!JSON.parse(localStorage.getItem('vein.agree') || 'null')?.at), '記錄同意時間');
  // 無障礙：img 都有 alt、可點的 div 有鍵盤
  for (const hs of ['#/', '#/store', '#/raffle']) { await p.goto('http://localhost:8767/' + hs); await p.W(1500); const r = await p.evaluate(() => ({ noAlt: [...document.querySelectorAll('img:not([alt])')].filter(i => i.offsetParent).length, rb: document.querySelectorAll('[role=button][tabindex="0"]').length })); ok(r.noAlt === 0, `${hs} 沒有缺 alt 的圖片（${r.noAlt}）`); }
  // 鍵盤操作：自訂可點元素按 Enter 會觸發
  ok(!p.errs.length, '未登入沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 3. 會員：隱私與資料
  p = await open(b, 'U2', false, '#/me', true);
  await p.goto('http://localhost:8767/#/store'); await p.W(2000);
  // 鍵盤：Tab 到 role=button 後按 Enter
  const h0 = await p.evaluate(() => location.hash); await p.focus('.af-mi'); await p.keyboard.press('Enter'); await p.W(800);
  const h1 = await p.evaluate(() => location.hash + (document.querySelector('dialog[open]') ? ' dlg' : ''));
  ok(h1 !== h0, `商品小卡：Tab 聚焦後按 Enter 會打開（${h0} → ${h1}）`);
  const nf = await p.evaluate(() => [...document.querySelectorAll('[role=button]')].filter(e => e.offsetParent && !e.hasAttribute('tabindex') && !['BUTTON', 'A'].includes(e.tagName)).length); ok(nf === 0, `role=button 都能用 Tab 聚焦（缺 ${nf}）`);
  await p.goto('http://localhost:8767/#/me/unsub'); await p.W(1800); ok(/隱私與資料/.test(await p.locator('dialog[open]').innerText().catch(() => '')), '#/me/unsub → 打開隱私與資料');
  await p.screenshot({ path: path.join(OUT, 'legal_05_privacy.png') });
  const mail = p.locator('dialog[open] input[aria-label="Email 通知"]'); ok(await mail.isChecked(), 'Email 通知預設開啟'); await mail.click(); await p.W(500);
  ok(await p.evaluate(() => __fdb.get('data/users/U2/prefs')?.mailOff === true), '取消訂閱 → prefs.mailOff=true');
  await p.click('dialog[open] .pf-it.danger'); await p.W(500);
  const dbtn = p.locator('dialog[open] .pv-del button.btn.danger'); ok(await dbtn.isDisabled(), '刪除申請：沒勾「我了解」不能送');
  await p.screenshot({ path: path.join(OUT, 'legal_06_delreq.png') });
  await p.fill('dialog[open] .pv-del textarea', '不再使用'); await p.click('dialog[open] .pv-ck input'); await dbtn.click(); await p.W(600);
  const dr = await p.evaluate(() => __fdb.get('delReq/U2')); ok(dr && dr.status === 'pending' && dr.why === '不再使用' && dr.uid === 'U2', '送出 → delReq/U2 pending');
  await p.evaluate(() => openPrivacy && openPrivacy()).catch(() => {}); await p.goto('http://localhost:8767/#/me/unsub'); await p.W(1800);
  ok(/刪除申請處理中/.test(await p.locator('dialog[open]').innerText()), '再打開 → 顯示處理中＋撤回');
  await p.screenshot({ path: path.join(OUT, 'legal_07_pending.png') });
  await p.click('dialog[open] .pv-pend button'); await p.W(600); ok(!(await p.evaluate(() => __fdb.get('delReq/U2'))), '撤回 → 申請刪除');
  // 個人資料設定入口
  await p.keyboard.press('Escape'); await p.W(200);
  ok(!p.errs.length, '會員沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 4. 管理員處理刪除申請
  docs['delReq/U2'] = { uid: 'U2', at: now - 864e5, why: '測試', name: '王小明', status: 'pending' };
  p = await open(b, 'AD', true, '#admin/delreq', true); await p.W(800);
  t = await p.evaluate(() => document.querySelector('dialog[open]')?.innerText || ''); ok(/刪除帳號申請/.test(t) && /待處理/.test(t), '後台：看得到刪除申請');
  await p.screenshot({ path: path.join(OUT, 'legal_08_admin.png') });
  await p.click('dialog[open] .phq-a button.btn.lime'); await p.W(600); ok(await p.evaluate(() => __fdb.get('delReq/U2').status === 'done'), '後台：按已處理 → status=done');
  ok(!p.errs.length, '管理員沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
