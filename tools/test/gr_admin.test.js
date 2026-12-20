// 禮物雨（後台）：設定頁可開關、選賣場、儲存；三種獎品圖示
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const now = Date.now();
  await ctx.addInitScript(d => { window.__SEED = d; localStorage.setItem('vein.ck', '1'); new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); },
    { me: 'S1', admin: true, names: { S1: 'SlowLeaf', S2: 'Ark.garden' }, docs: { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'shops/S2': { name: 'Ark.garden', owner: 'S2' }, 'site/sellers': { approved: { S1: { at: 1 }, S2: { at: 1 } } }, 'shops/S2/plants/Q1': { code: 'AN-ARK-1', shop: 'S2', status: 'available', species: 'Anthurium' },
      'lives/E9': { title: '舊場', phase: 'draft', startAt: now + 864e5, dur: 60, snipe: 10 } } });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message+' '+(e.stack||'').split('\n')[1])); await p.goto('http://localhost:8767/'); await p.waitForTimeout(3500);
  // 新增拍賣會
  await p.evaluate(() => __vein.evEdit('live', null)); await p.waitForTimeout(600);
  const cb = p.locator('.gr-ed input[type=checkbox]'); ok(await cb.isVisible() && !(await cb.isChecked()), '新增拍賣會：有「🎁 禮物雨模式」開關，預設關');
  ok(await p.locator('.gr-ed-b').isHidden(), '關的時候不顯示細項'); await cb.check(); await p.waitForTimeout(200);
  ok(await p.locator('.gr-ed-b').isVisible(), '打開 → 顯示「哪些拍品有禮物雨」');
  const sv = await p.locator('.gr-ed select').inputValue(); ok(sv === 'S1', '預設：只有我自己的拍品（由我提供禮物）');
  const hint = await p.locator('.gr-ed-b .hint').innerText(); ok(/機率不公開/.test(hint) && !/\d+ ?%/.test(hint), '後台說明也不寫機率');
  await p.locator('.gr-ed').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, 'gr_08_admin.png') });
  await p.fill('.ev-ed input[placeholder^="例如：週五夜"]', '聖誕夜｜禮物雨拍賣會');
  await p.evaluate(() => { const i = document.querySelector('.ev-ed input[type=datetime-local]'); i.value = '2026-12-24T21:30'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.locator('.ev-ed button.btn.pri.lg', { hasText: '儲存' }).click(); await p.waitForTimeout(800);
  const saved = await p.evaluate(() => [...__fdb.store.entries()].filter(([k, v]) => /^lives\/[^/]+$/.test(k) && v.title === '聖誕夜｜禮物雨拍賣會').map(([k, v]) => v.gr));
  ok(saved.length === 1 && saved[0].on === true && saved[0].by === 'S1', '儲存後 gr={on:true,by:S1} → ' + JSON.stringify(saved));
  // 舊場：打開 → 改成全部 → 儲存；再關掉
  await p.evaluate(() => __vein.evEdit('live', { id: 'E9', kind: 'live', ...__fdb.get('lives/E9') })); await p.waitForTimeout(600);
  await p.locator('.gr-ed input[type=checkbox]').check(); await p.selectOption('.gr-ed select', ''); await p.locator('.ev-ed button.btn.pri.lg', { hasText: '儲存' }).click(); await p.waitForTimeout(700);
  let g = await p.evaluate(() => __fdb.get('lives/E9').gr); ok(g && g.on === true && g.by === '', '舊場改成「全部拍品都有機會」→ ' + JSON.stringify(g));
  await p.evaluate(() => __vein.evEdit('live', { id: 'E9', kind: 'live', ...__fdb.get('lives/E9') })); await p.waitForTimeout(600);
  ok(await p.locator('.gr-ed input[type=checkbox]').isChecked() && await p.locator('.gr-ed select').inputValue() === '', '再打開設定：狀態有保留');
  await p.locator('.gr-ed input[type=checkbox]').uncheck(); await p.locator('.ev-ed button.btn.pri.lg', { hasText: '儲存' }).click(); await p.waitForTimeout(700);
  g = await p.evaluate(() => __fdb.get('lives/E9').gr); ok(g && g.on === false, '關掉禮物雨 → 儲存 on:false');
  ok(!errs.length, '後台操作沒有 JS 錯誤 ' + errs.join('|'));
  // 獎品圖示
  await p.evaluate(() => { document.body.innerHTML = ''; document.body.style.cssText = 'background:#0A0B0D;display:flex;gap:18px;padding:30px;flex-wrap:wrap;color:#fff;font:700 14px sans-serif'; [['pup', '母本側芽'], ['sd', '花燭小苗'], ['rq', '紅皇后 F2']].forEach(([k, t]) => { const d = document.createElement('div'); d.style.cssText = 'display:grid;justify-items:center;gap:8px;background:#1b1d22;border-radius:16px;padding:14px'; d.append(__vein.grIcon(k, 90)); d.append(t); document.body.append(d); }); });
  ok(await p.evaluate(() => document.querySelectorAll('svg').length) === 3, '三種獎品圖示都畫得出來'); await p.screenshot({ path: path.join(OUT, 'gr_09_icons.png'), clip: { x: 0, y: 0, width: 390, height: 200 } });
  const e2 = errs.filter(e => !/hsFrame/.test(e)); ok(!e2.length, '沒有 JS 錯誤（清空頁面畫圖示造成的除外）' + e2.join('|')); console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
