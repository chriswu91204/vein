// 數量可以直接輸入（周邊 100 個不用點 100 次）＋按住連加
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } },
  'shops/S1/plants/G1': { kind: 'goods', lot: true, gname: '3 吋透明盆', species: '3 吋透明盆', gcat: 'pot', price: 12, stock: 500, status: 'available', listed: true, desc: '透明好觀察根', imgs: [{ f: '_pv/03de058e-1923.jpeg', t: '_pv/03de058e-1923.jpeg' }], coverThumb: '_pv/03de058e-1923.jpeg', thumb: '_pv/03de058e-1923.jpeg', code: '', shop: 'S1', createdAt: iso(now), updatedAt: now },
  'shops/S1/plants/L1': { lot: true, species: 'Anthurium Red Queen', cultivar: 'F2 小苗', kind: 'seedling', price: 300, stock: 40, status: 'available', code: 'AN-SWL-00700', shop: 'S1', thumb: '_pv/5243e728-568.jpeg', coverThumb: '_pv/5243e728-568.jpeg', media: [{ type: 'image', url: '_pv/5243e728-568.jpeg' }], createdAt: iso(now) } };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: 'U2', names: { S1: 'SlowLeaf', U2: '王小明' }, docs: { ...docs, 'profiles/U2': { name: '王小明', phoneVerified: true } } });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8767/#/goods/G1'); await p.waitForTimeout(3500);
  const q = p.locator('.qty .qty-v:visible').first(); ok(await q.count() === 1 && await q.evaluate(e => e.tagName) === 'INPUT', '周邊商品頁：數量是可以打字的欄位');
  ok(await q.getAttribute('inputmode') === 'numeric', '手機跳出數字鍵盤');
  await q.tap(); await p.keyboard.type('100'); await p.waitForTimeout(200);
  ok(await q.inputValue() === '100', '點一下直接打 100（原本的 1 會被全選取代）');
  await p.locator('.gq-b2.cart:visible').first().click(); await p.waitForTimeout(800);
  ok(await p.evaluate(() => (JSON.parse(localStorage.getItem('vein.prefs') || '{}').cartQty || {}).G1 || __vein?.S?.prefs?.cartQty?.G1) === 100, '沒按其他地方就直接加入購物車 → 數量 100');
  await q.fill(''); await q.type('9999'); await q.press('Enter'); await p.waitForTimeout(400);
  ok(await q.inputValue() === '500', '超過庫存 → 自動變成最多 500'); ok(/最多只能買 500/.test(await p.locator('body').innerText()), '跳提示「最多只能買 500 件」');
  await q.fill(''); await q.type('ab0'); await q.press('Enter'); await p.waitForTimeout(300); ok(await q.inputValue() === '1', '亂打字母／0 → 回到 1');
  await q.fill(''); await q.type('12'); await q.press('Enter');
  const plus = p.locator('.qty:visible button[aria-label="增加"]').first(); const bb = await plus.boundingBox();
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(2600); await p.mouse.up(); await p.waitForTimeout(200);
  const held = +(await q.inputValue()); ok(held > 40, '按住 ＋ 會連續加（而且越加越快）：12 → ' + held);
  await plus.click(); ok(+(await q.inputValue()) === held + 1, '點一下 ＋ 還是 +1');
  await q.fill(''); await q.type('100'); await q.press('Enter'); await p.locator('.qty:visible').first().scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, 'qty_01_goods.png') });
  // 購物車：也可以直接改
  await p.evaluate(() => document.querySelector('#navCart').click()); await p.waitForTimeout(1500);
  const cq = p.locator('dialog[open] .crow .qty-v').first(); ok(await cq.count() === 1, '購物車也能直接改數量');
  if (await cq.count()) { ok(await cq.inputValue() === '100', '購物車顯示 100'); await cq.fill('250'); await cq.press('Enter'); await p.waitForTimeout(600);
    ok(/3,000|3000/.test(await p.locator('dialog[open] .crow').first().innerText()), '改成 250 → 小計 NT$3,000'); await p.screenshot({ path: path.join(OUT, 'qty_02_cart.png') }); }
  // 整盤植物
  await p.keyboard.press('Escape'); await p.evaluate(() => { location.hash = '#/plant/L1'; }); await p.waitForTimeout(1800);
  const lq = p.locator('.by-qty .qty-v:visible').first(); if (await lq.count()) { await lq.fill('30'); await lq.press('Enter'); await p.waitForTimeout(300); ok(/9,000|9000/.test(await p.locator('.by-sub').innerText()), '整盤小苗也能直接打 30 株 → NT$9,000'); } else ok(false, '整盤小苗頁找不到數量欄位');
  ok(!errs.length, '沒有 JS 錯誤 ' + errs.join('|')); console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
