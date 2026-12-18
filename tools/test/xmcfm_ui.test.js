// 交換禮物確認彈窗（使用者）＋後台預覽
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const ship = { name: '王', phone: '0912', k: 'store', place: '門市' };
const mk = () => { const d = { 'xg/main': { on: true, phase: 'reg', min: 500, regEnd: now + 864e5, matchAt: now + 864e5 + 6e4, shipBy: now + 4 * 864e5, nOk: 3, cfmOpen: true, nCfm: 1 } };
  [['U2', '天鵝絨 實生', 600], ['U3', '水晶花燭', 800], ['U4', '紅皇后 F2', 1500]].forEach(([u, n, v]) => d['xgE/' + u] = { uid: u, name: n, val: v, status: 'ok', ship, img: 'm/xmas/muchlis.jpg', at: now - 1e6 });
  d['xgE/U4'].cfm = true; d['xgDraft/main'] = { pairs: { U2: 'U3', U3: 'U4', U4: 'U2' }, at: now - 6e4, n: 3 }; return d; };
(async () => { const b = await chromium.launch();
  const open = async (me, admin, hash, docs) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me, admin, names: { U2: '王小明', U3: '林小姐', U4: '陳先生', AD: '站長' }, docs });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/' + hash); await p.waitForTimeout(4500); return p; };
  // 1. 一進首頁就跳出
  let p = await open('U2', false, '#/', mk());
  ok(await p.locator('.xmc').isVisible(), '有參加的人一進首頁就跳出確認視窗');
  ok(/封號/.test(await p.locator('.xmc').innerText()), '說明確認後沒寄會封號');
  const yes = p.locator('.xmc .xm-go'); ok(await yes.isDisabled(), '沒勾「我了解」不能按確認');
  await p.screenshot({ path: path.join(OUT, 'xmcfm_01.png') });
  await p.click('.xmc-ck input'); await yes.click(); await p.waitForTimeout(700);
  ok(await p.evaluate(() => __fdb.get('xgE/U2').cfm === true && __fdb.get('xgE/U2').cfmAt > 0), '確認 → cfm=true');
  ok(!(await p.locator('.xmc').count()), '視窗關閉');
  ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  p = await open('U4', false, '#/', mk()); ok(!(await p.locator('.xmc').count()), '確認過的人（U4）不會再跳'); await p.context().close();
  // 2. 退出
  p = await open('U3', false, '#/', mk()); ok(await p.locator('.xmc').isVisible(), 'U3 也會跳');
  const no = await p.$('.xmc button:has-text("退出")'); await no.click(); await p.waitForTimeout(200); ok((await no.innerText()) === '確定？', '退出要按兩次（先問「確定？」）'); await no.click(); await p.waitForTimeout(700);
  ok(await p.evaluate(() => __fdb.get('xgE/U3').cfm === false), '選退出 → cfm=false');
  // 稍後再說
  await p.context().close(); p = await open('U3', false, '#/raffle', (() => { const d = mk(); return d; })());
  await p.click('.xmc-later'); await p.waitForTimeout(300); ok(!(await p.locator('.xmc').count()), '稍後再說 → 關掉');
  await p.goto('http://localhost:8767/#/xmas'); await p.waitForTimeout(2500);
  ok(/請確認能如期寄出/.test(await p.locator('.xm').innerText()), '活動頁顯示「請確認能如期寄出」＋去確認');
  await p.evaluate(() => document.querySelector('.xm-tl')?.scrollIntoView({ block: 'center' })); await p.screenshot({ path: path.join(OUT, 'xmcfm_02.png') });
  ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 3. 沒參加的人不會跳
  p = await open('U9', false, '#/', mk()); ok(!(await p.locator('.xmc').count()), '沒參加的人不會跳'); await p.context().close();
  // 4. 後台
  p = await open('AD', true, '#admin/xmas', mk()); await p.click('dialog[open] .sd-seg button:has-text("配對")'); await p.waitForTimeout(900);
  const t = await p.locator('dialog[open] .xd').innerText(); ok(/已確認 1/.test(t) && /未回覆 2/.test(t), '後台：確認統計 ' + t.split('\n').slice(0, 3).join(' '));
  ok(await p.locator('dialog[open] .xd .xf-r').count() === 3, '後台：預覽 3 組');
  await p.screenshot({ path: path.join(OUT, 'xmcfm_03.png') });
  ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|'));
  console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
