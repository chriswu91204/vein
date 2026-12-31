// 拍賣會頁：點母本／父本可以看大圖（VEIN 上的親本看全部照片、不在 VEIN 上的親本看登錄的照片、沒照片的不能點）
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const IM = '_pv/03de058e-1923.jpeg';
const pl = (o) => ({ species: 'Anthurium', status: 'available', createdAt: iso(now - 1e7), shop: 'S1', thumb: IM, coverThumb: IM, media: [{ type: 'image', url: IM }], ...o });
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } },
  'shops/S1/plants/D1': pl({ code: 'AN-SWL-00100', cultivar: 'Red Queen F2', kind: 'mother', media: [{ type: 'image', url: IM }, { type: 'image', url: IM + '?2' }, { type: 'video', url: 'x.mp4' }] }),
  'shops/S1/plants/P1': pl({ code: 'AN-SWL-00601', kind: 'seedling', dadId: 'D1', dadCode: 'AN-SWL-00100', momCode: 'EXT-1', momExt: { name: 'Crystallinum 外購母本', media: [{ type: 'image', url: IM + '?m1' }, { type: 'image', url: IM + '?m2' }, { type: 'image', url: IM + '?m3' }] } }),
  'shops/S1/plants/P2': pl({ code: 'AN-SWL-00602', kind: 'seedling', momCode: 'HID-1', momExt: { name: '保密母本' }, dadCode: 'HID-2' }),
  'lives/E1/lots/P1': { pid: 'P1', shop: 'S1', code: 'AN-SWL-00601', start: 1, ord: 1, status: 'live', at: 1 }, 'lives/E1/lots/P2': { pid: 'P2', shop: 'S1', code: 'AN-SWL-00602', start: 1, ord: 2, status: 'ok', at: 2 },
  'lives/E1': { title: '跨年夜拍賣會', dur: 60, snipe: 10, phase: 'on', startAt: now - 6e4, now, cur: { lid: 'P1', pid: 'P1', shop: 'S1', i: 0, start: 1, n: 0, startedAt: now - 5000, previewUntil: now - 1000, endsAt: now + 50000, code: 'AN-SWL-00601' } } };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: 'U2', names: { S1: 'SlowLeaf' }, docs });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8767/#/live/E1'); await p.waitForTimeout(4000);
  const cards = p.locator('.lvln .lvln-p'); ok(await cards.count() === 2, '現在這件顯示母本 × 父本');
  await p.screenshot({ path: path.join(__dirname, 'out/lv_parents.png') });
  const mom = cards.nth(0), dad = cards.nth(1);
  ok(await mom.evaluate(e => e.tagName === 'BUTTON') && await mom.locator('.lvln-zm').count() === 1, '母本（不在 VEIN 上、有登錄照片）可以點，有放大鏡提示');
  await mom.click(); await p.waitForTimeout(600); ok(await p.locator('.lb').count() === 1 && /\/\s*3\b/.test(await p.locator('.lb-n').innerText().catch(() => '')), '點母本：打開登錄的 3 張照片（' + await p.locator('.lb-n').innerText().catch(() => '') + '）');
  await p.screenshot({ path: path.join(__dirname, 'out/lv_parents_lb.png') }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); if (await p.locator('.lb').count()) { await p.locator('.lb').evaluate(x => x._close ? x._close() : x.remove()); }
  await dad.click(); await p.waitForTimeout(600); ok(await p.locator('.lb').count() === 1 && /\/\s*2\b/.test(await p.locator('.lb-n').innerText().catch(() => '')), '點父本（VEIN 上的植物）：打開它的 2 張照片（不含影片）');
  await p.locator('.lb').evaluate(x => x._close ? x._close() : x.remove());
  // 下一件：保密親本（沒有照片）不能點
  await p.evaluate(() => { const t = Date.now(); __fdb.update('lives/E1', { now: t, cur: { lid: 'P2', pid: 'P2', shop: 'S1', i: 1, start: 1, n: 0, startedAt: t - 5000, previewUntil: t - 1000, endsAt: t + 50000, code: 'AN-SWL-00602' } }); });
  await p.waitForTimeout(1500); const c2 = p.locator('.lvln .lvln-p'); ok(await c2.count() >= 1 && await c2.nth(0).evaluate(e => e.tagName !== 'BUTTON') && await p.locator('.lvln .lvln-zm').count() === 0, '沒有照片的親本：不能點、沒有放大鏡');
  ok(!errs.length, '沒有錯誤 ' + errs.join(' | ')); await b.close(); console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })();
