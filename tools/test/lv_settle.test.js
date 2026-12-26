// 拍賣會：時間到「結算中」不再顯示領先、主動向伺服器要最新狀態、舊快照不蓋新資料
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const pl = (code, o = {}) => ({ code, species: 'Anthurium warocqueanum', kind: 'seedling', status: 'available', price: 1000, createdAt: iso(now - 1e7), photoCount: 1, shop: 'S1', ...o });
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'site/verified': { uids: { S1: true } }, 'profiles/U2': { name: '王小明', phoneVerified: true },
  'shops/S1/plants/A1': pl('AN-SWL-00501'), 'shops/S1/plants/A2': pl('AN-SWL-00502'),
  'lives/E1': { title: '測試拍賣會', phase: 'on', dur: 60, snipe: 10, startAt: now - 6e4, now: now, cur: { lid: 'A1', pid: 'A1', shop: 'S1', i: 0, start: 500, top: { uid: 'U2', amt: 900, at: now - 2000 }, n: 5, startedAt: now - 5e4, previewUntil: now - 4e4, endsAt: now + 9000, code: 'AN-SWL-00501' } },
  'lives/E1/lots/A1': { pid: 'A1', shop: 'S1', code: 'AN-SWL-00501', start: 500, ord: 1, status: 'live', at: now - 1e6 }, 'lives/E1/lots/A2': { pid: 'A2', shop: 'S1', code: 'AN-SWL-00502', start: 500, ord: 2, status: 'ok', at: now - 1e6 } };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: 'U2', names: { S1: 'SlowLeaf', U2: '王小明', U3: '林小姐' }, docs });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); const W = t => p.waitForTimeout(t);
  await p.goto('http://localhost:8767/#/live/E1'); await W(3500);
  const bt = () => p.evaluate(() => { const b = document.querySelector('.lv-bid'); return b ? b.innerText.replace(/\n/g, ' ') + (b.disabled ? ' [disabled]' : '') : ''; });
  ok(/目前領先/.test(await bt()) && /仍可能被超越/.test(await bt()), '領先時寫「目前領先・最後幾秒仍可能被超越」：' + await bt());
  // 舊快照晚到不能蓋掉新的
  await p.evaluate(n => { __fdb.update('lives/E1', { now: n - 5000, 'cur.top': { uid: 'U9', amt: 100, at: 0 } }); }, now);
  await W(400); ok(!/U9|100/.test(await p.locator('.lv-price').innerText()), '比較舊的快照不會蓋掉畫面');
  await p.evaluate(n => { __fdb.update('lives/E1', { now: n + 1000, 'cur.top': { uid: 'U2', amt: 900, at: n } }); }, now);
  // 等到時間到
  await p.waitForFunction(() => /結算中/.test(document.querySelector('.lv-bid')?.innerText || ''), null, { timeout: 15000 }).catch(() => {});
  ok(/結算中/.test(await bt()) && /disabled/.test(await bt()), '時間到 → 「⏳ 結算中…以伺服器最後結果為準」、不能按：' + await bt());
  ok(!/👑/.test(await p.locator('.lv-price').innerText()) && /結算中/.test(await p.locator('.lv-lead2').innerText()), '結算中不再顯示 👑 領先');
  ok(await p.evaluate(() => (window.__srvGets || 0) >= 2), '最後幾秒＋時間到：主動向伺服器要最新狀態（' + await p.evaluate(() => window.__srvGets || 0) + ' 次）');
  await p.screenshot({ path: path.join(OUT, 'lv_settle_01.png') });
  // 伺服器結果：其實最後一秒被 U3 超過
  await p.evaluate(n => { __fdb.update('lives/E1', { now: Date.now(), cur: { lid: 'A1', pid: 'A1', shop: 'S1', i: 0, start: 500, top: { uid: 'U3', amt: 950, at: Date.now() - 500 }, n: 6, startedAt: n - 5e4, previewUntil: n - 4e4, endsAt: Date.now() - 100, gapUntil: Date.now() + 8000, result: 'sold', code: 'AN-SWL-00501' } }); }, now);
  await W(800); const rs = await p.locator('.lv-res').innerText().catch(() => ''); ok(/成交/.test(rs) && !/你/.test(rs), '伺服器結果顯示給得標者：' + rs.replace(/\n/g, ' '));
  await p.screenshot({ path: path.join(OUT, 'lv_settle_02.png') });
  ok(!errs.length, '沒有 JS 錯誤 ' + errs.join('|'));
  console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
