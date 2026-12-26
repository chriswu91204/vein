// 拍賣會報名：拍品加影片（iPhone 選檔沒反應、提示被對話框蓋住、超過 20 秒被擋）
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'site/verified': { uids: { S1: true } }, 'profiles/S1': { name: 'SlowLeaf', phoneVerified: true },
  'shops/S1/plants/P1': { code: 'AN-SWL-00001', species: 'Anthurium warocqueanum', kind: 'seedling', status: 'available', price: 1200, createdAt: iso(now - 1e7), listedAt: now - 1e7, photoCount: 0, shop: 'S1' },
  'lives/E1': { title: '測試拍賣會', phase: 'reg', regOpen: true, approve: 'auto', dur: 60, startAt: now + 864e5, regEnd: now + 8e7, kind: 'live' },
  'lives/E1/lots/P1': { pid: 'P1', shop: 'S1', status: 'ok', start: 100, at: now - 1e5, code: 'AN-SWL-00001', name: 'Anthurium warocqueanum' } };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); localStorage.setItem('vein.evtut.live', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: 'S1', names: { S1: 'SlowLeaf' }, docs });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); const W = t => p.waitForTimeout(t);
  await p.goto('http://localhost:8767/#/reg/live/E1'); await W(3500);
  const btn = p.locator('dialog[open] button:has-text("加影片")'); ok(await btn.count() > 0, '報名視窗有「🎬 加影片」');
  // 短片
  let [fc] = await Promise.all([p.waitForEvent('filechooser'), btn.first().click()]);
  ok(await p.evaluate(() => [...document.querySelectorAll('input[type=file]')].some(i => i.isConnected && i.closest('dialog[open]'))), '選檔的 input 放在畫面裡（iPhone 才會觸發）');
  await fc.setFiles('/home/claude/work/t4.webm'); await W(400);
  const vis = await p.evaluate(() => { const t = document.querySelector('.toast'); if (!t) return 'none'; const r = t.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t.contains(top) ? 'visible:' + t.textContent : 'covered:' + t.textContent; });
  ok(/^visible/.test(vis), '上傳中的提示看得到（不被對話框蓋住）：' + vis);
  await p.screenshot({ path: path.join(OUT, 'lv_vid_01.png') });
  await p.waitForFunction(() => /已加入拍品影片|失敗/.test([...document.querySelectorAll('.toast')].map(t => t.textContent).join()), null, { timeout: 30000 }).catch(() => {});
  const t1 = await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join('|')); ok(/已加入拍品影片/.test(t1), '4 秒影片 → 成功：' + t1);
  await p.screenshot({ path: path.join(OUT, 'lv_vid_02.png') });
  await W(3000);
  // 150 秒 → 明確提示
  [fc] = await Promise.all([p.waitForEvent('filechooser'), p.locator('dialog[open] button:has-text("影片")').first().click()]); await fc.setFiles('/home/claude/work/t150.webm');
  await p.waitForFunction(() => /2 分鐘以內/.test([...document.querySelectorAll('.toast')].map(t => t.textContent).join()), null, { timeout: 30000 }).catch(() => {});
  ok(/2 分鐘以內/.test(await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join('|'))), '超過 2 分鐘 → 提示要剪短');
  ok(!errs.length, '沒有 JS 錯誤 ' + errs.join('|'));
  console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
