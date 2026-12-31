// 錄拍賣會示範影片（本機假資料）：開拍 → 看父母本大圖 → 大家出價 → 得標 → 觸發小遊戲（輪盤＋教學＋倒數）→ 拉霸 → 揭曉 → 下一件
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
const I = n => 'https://img.test/' + n + '.jpg';
const pl = o => ({ species: 'Anthurium', status: 'available', createdAt: iso(now - 1e7), shop: 'S1', ...o, thumb: o.img, coverThumb: o.img, media: [{ type: 'image', url: o.img }] });
const PR = [{ t: 'Apple AirPods 5', ic: 'box', img: I('p0'), x: '3 倍' }, { t: '隨機花燭 帶活性保持花牌', ic: 'box', img: I('p1'), x: '3 倍' }, { t: '隨機紅皇后小苗', ic: 'rq', img: I('p2'), x: '5 倍' }, { t: '隨機花燭小苗', ic: 'sd', img: I('p3'), x: '5 倍' }, { t: '科培基 1 顆', ic: 'box', img: I('p4') }];
const GAMES = ['rain', 'slot', 'wheel', 'plinko', 'fish', 'cross', 'mines', 'pump'];
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'profiles/ME': { name: '我', phoneVerified: true },
  'shops/S1/plants/M1': pl({ code: 'AN-SWL-00330', cultivar: 'Red Queen F2', kind: 'mother', img: I('m1') }), 'shops/S1/plants/D1': pl({ code: 'AN-SWL-00331', cultivar: 'Red Diamond', kind: 'mother', img: I('d1') }),
  'shops/S1/plants/P1': pl({ code: 'AN-SWL-00360', cultivar: 'Red Diamond × Red Queen F2', kind: 'seedling', momId: 'M1', momCode: 'AN-SWL-00330', dadId: 'D1', dadCode: 'AN-SWL-00331', img: I('l1') }),
  'shops/S1/plants/P2': pl({ code: 'AN-SWL-00353', cultivar: '魅惑魔女', kind: 'mother', img: I('l2') }), 'shops/S1/plants/P3': pl({ code: 'AN-SWL-00354', cultivar: 'Pink Dream 2.0', kind: 'mother', img: I('l3') }),
  'lives/E1/lots/P1': { pid: 'P1', shop: 'S1', code: 'AN-SWL-00360', start: 1, ord: 1, status: 'live', at: 1 }, 'lives/E1/lots/P2': { pid: 'P2', shop: 'S1', code: 'AN-SWL-00353', start: 1, ord: 2, status: 'ok', at: 2 }, 'lives/E1/lots/P3': { pid: 'P3', shop: 'S1', code: 'AN-SWL-00354', start: 1, ord: 3, status: 'ok', at: 3 },
  'lives/E1': { title: '跨年夜｜必中小遊戲拍賣會', dur: 60, snipe: 10, phase: 'on', startAt: now - 6e4, now, gr: { on: true, by: 'S1', games: GAMES, prizes: PR, nil: false, lmx: 1.5 },
    cur: { lid: 'P1', pid: 'P1', shop: 'S1', i: 0, start: 1, n: 0, startedAt: now, previewUntil: now - 1, endsAt: now + 60000, code: 'AN-SWL-00360' } } };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: 'ME', names: { S1: 'SlowLeaf', ME: '我', U3: '綠手指小陳', U4: '葉控阿美' }, docs });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.startsWith('https://img.test/')) return r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(path.join(OUT, 'pimg', u.split('/').pop())) }); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8767/#/live/E1'); await p.waitForTimeout(3500);
  const set = (o) => p.evaluate(o => { const t = Date.now(); const c = __fdb.get('lives/E1').cur; __fdb.update('lives/E1', { now: t, cur: { ...c, ...o(t, c) } }); }, o);
  // 重新從 22 秒開始倒數，讓影片節奏緊湊
  await p.evaluate(() => { const t = Date.now(); const c = __fdb.get('lives/E1').cur; __fdb.update('lives/E1', { now: t, cur: { ...c, endsAt: t + 22000 } }); });
  const cdp = await ctx.newCDPSession(p); const F = []; cdp.on('Page.screencastFrame', async f => { F.push({ d: f.data, t: f.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1 });
  const W = ms => p.waitForTimeout(ms), bid = (uid, amt) => p.evaluate(([uid, amt]) => { const t = Date.now(); const c = __fdb.get('lives/E1').cur; __fdb.update('lives/E1', { now: t, cur: { ...c, top: { uid, amt, at: t }, n: (c.n || 0) + 1 } }); }, [uid, amt]);
  await W(1800);
  await p.locator('.lvln .lvln-p').nth(0).click(); await W(1600); await p.locator('.lb').evaluate(x => x._close ? x._close() : x.remove()).catch(() => {}); await W(500);
  await p.locator('.lvln .lvln-p').nth(1).click(); await W(1400); await p.locator('.lb').evaluate(x => x._close ? x._close() : x.remove()).catch(() => {}); await W(600);
  await bid('U3', 1200); await W(1300); await bid('U4', 1800); await W(1300); await bid('U3', 2400); await W(1200);
  await p.locator('.lv-bid, .lv-bidbtn, button:has-text("出價")').first().click().catch(() => {}); await W(400); await bid('ME', 3000); await W(1500);
  await bid('U4', 3500); await W(1100); await bid('ME', 4000); await W(1300);
  // 結標：我得標，觸發小遊戲（拉霸）
  await p.evaluate(() => { const t = Date.now(); const c = __fdb.get('lives/E1').cur; __fdb.update('lives/E1', { now: t, cur: { ...c, endsAt: t - 50, result: 'sold', gapUntil: t + 11000 + 16000, gift: { mode: 'slot', i: 3, k: 'p3', t: '隨機花燭小苗', ic: 'sd', img: 'https://img.test/p3.jpg', at: t, go: t + 11000 } } }); });
  await W(11800);
  await p.locator('.gmx-lever').click().catch(() => {}); await W(1300); for (const k of [2, 0, 1]) { await p.locator('.gmx-stop').nth(k).click().catch(() => {}); await W(800); }
  await W(5200);
  // 下一件
  await p.evaluate(() => { const t = Date.now(); __fdb.update('lives/E1/lots/P1', { status: 'sold', winner: 'ME', final: 4000, gift: { t: '隨機花燭小苗', k: 'p3', mode: 'slot' } }); __fdb.update('lives/E1/lots/P2', { status: 'live' }); __fdb.update('lives/E1', { now: t, nSold: 1, cur: { lid: 'P2', pid: 'P2', shop: 'S1', i: 1, start: 1, n: 0, startedAt: t, previewUntil: t + 4000, endsAt: t + 64000, code: 'AN-SWL-00353' } }); });
  await W(5500);
  await cdp.send('Page.stopScreencast'); fs.writeFileSync(path.join(OUT, 'lv_demo_frames.json'), JSON.stringify(F)); console.log('frames', F.length, 'errs', errs.join(' | ') || 'none'); await b.close(); })();
