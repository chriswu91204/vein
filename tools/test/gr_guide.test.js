// 拍賣會頁：「玩法」按鈕打開小遊戲說明，列出這場的遊戲、獎品與公開倍數（不顯示百分比）
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8');
const GAMES = ['rain', 'slot', 'wheel', 'plinko', 'fish', 'cross', 'mines', 'pump'];
const PR = [{ t: 'Apple AirPods 5', ic: 'box', x: '3 倍' }, { t: '隨機花燭 帶活性保持花牌', ic: 'box', x: '3 倍' }, { t: '隨機紅皇后小苗', ic: 'rq', x: '5 倍' }, { t: '隨機花燭小苗', ic: 'sd', x: '5 倍' }, { t: '科培基 1 顆', ic: 'box' }];
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } },
  'lives/E1': { title: '跨年夜｜必中小遊戲拍賣會', dur: 60, snipe: 10, phase: 'reg', regOpen: true, startAt: Date.now() + 864e5, gr: { on: true, by: 'S1', mode: 'rain', games: GAMES, prizes: PR, nil: false, lmx: 1.5, txt: '跨年夜每一件得標都會觸發小遊戲' } } };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: 'U2', names: { S1: 'SlowLeaf', U2: '王小明' }, docs });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8767/#/live/E1'); await p.waitForTimeout(3500);
  ok(await p.locator('.lv-gg').count() === 1, '拍賣會頁頂端有「玩法」按鈕');
  ok(await p.locator('.gr-rule-btn').count() === 1, '說明卡片可以點開看全部玩法');
  await p.locator('.lv-gg').click(); await p.waitForTimeout(500);
  const t = await p.locator('.grg').innerText().catch(() => '');
  ok(/這場有 8 種遊戲/.test(t), '列出這場 8 種遊戲'); ok(!/開飛機/.test(t), '沒有開飛機');
  ok(['禮物雨', '拉霸', '轉盤', '彈珠台', '釣魚', '過馬路', '挖寶', '吹氣球'].every(k => t.includes(k)), '每種遊戲都有名稱與玩法');
  ok((t.match(/機率 ×3/g) || []).length === 2 && (t.match(/機率 ×5/g) || []).length === 2, '大獎顯示「機率 ×3」、小苗「機率 ×5」');
  ok(!/\d+(\.\d+)?\s*%/.test(t), '說明裡沒有任何百分比');
  ok(/再 ×1\.5/.test(t), '會爆的遊戲標示中獎機率再 ×1.5');
  await p.screenshot({ path: path.join(__dirname, 'out/gr_guide.png') });
  await p.keyboard.press('Escape').catch(() => {}); await p.locator('.grg-x').click().catch(() => {}); await p.waitForTimeout(300);
  ok(await p.locator('.grg').count() === 0, '關閉後回到拍賣會頁');
  ok(!errs.length, '沒有錯誤 ' + errs.join(' | '));
  console.log('PASS', pass, 'FAIL', fail); await b.close(); })();
