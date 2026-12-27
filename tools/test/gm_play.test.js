// 九種彩蛋遊戲：得標者實際操作 ＋ 旁觀者同步看到一樣的畫面（本機假伺服器），同時錄影
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now0 = Date.now(), iso = t => new Date(t).toISOString();
const POT = fs.readFileSync(path.join(__dirname, '../../public/_pv/03de058e-1923.jpeg'));
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const ONLY = process.argv[2] ? process.argv[2].split(',') : null;
const PR = [{ t: '紅皇后 F2', d: 'Anthurium Red Queen F2', ic: 'rq' }, { t: '萬象盆 ×3', d: '側開孔加高方口', ic: 'pot', img: 'https://img.test/pot.jpg' }, { t: '母本側芽', d: '隨機一株', ic: 'pup' }, { t: '介質一包', d: '', ic: 'mix' }];
const IM = '_pv/86a8b0da-IMG_7446.jpeg';
const docs = mode => ({ 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'profiles/U2': { name: '王小明', phoneVerified: true },
  'shops/S1/plants/P1': { code: 'AN-SWL-00601', species: 'Anthurium Red Queen', cultivar: 'F2', kind: 'seedling', status: 'available', createdAt: iso(now0), shop: 'S1', thumb: IM, coverThumb: IM, media: [{ type: 'image', url: IM }] },
  'lives/E1/lots/P1': { pid: 'P1', shop: 'S1', code: 'AN-SWL-00601', start: 1000, ord: 1, status: 'live', at: now0 },
  'lives/E1': { title: '新年｜彩蛋拍賣會', dur: 60, snipe: 10, gr: { on: true, by: 'S1', mode, games: [mode], prizes: PR, nil: true }, phase: 'on', startAt: now0 - 6e4, now: now0, cur: { lid: 'P1', pid: 'P1', shop: 'S1', i: 0, start: 1000, top: { uid: 'U2', amt: 6800, at: now0 }, n: 4, startedAt: now0 - 3e4, previewUntil: now0 - 2e4, endsAt: now0 + 3e5, code: 'AN-SWL-00601' } } });
(async () => { const b = await chromium.launch();
  const open = async (me, mode) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me, names: { S1: 'SlowLeaf', U2: '王小明', U9: '路人' }, docs: docs(mode) });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('https://img.test/')) return r.fulfill({ contentType: 'image/jpeg', body: POT }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/#/live/E1'); await p.waitForTimeout(3300); return p; };
  const rec = async p => { const cdp = await p.context().newCDPSession(p); const F = []; cdp.on('Page.screencastFrame', async f => { F.push({ d: f.data, t: f.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 }); return async n => { await cdp.send('Page.stopScreencast'); fs.writeFileSync(path.join(OUT, n + '_frames.json'), JSON.stringify(F)); }; };
  // 假伺服器（只在得標者頁面）：處理闖關動作；L＝這次最多能過幾關
  const srv = (p, L) => p.evaluate(L => { setInterval(() => { for (const [k, v] of [...__fdb.store.entries()]) { if (!k.startsWith('liveMove/') || v.res) continue; __fdb.update(k, { res: 'x' });
      const e = __fdb.get('lives/E1'), c = e.cur, g = c.gift; if (!g || g.st !== 'play') continue; const P = e.gr.prizes, LV = g.lvl.map(i => P[i]), now = Date.now();
      const end = (st, lv) => { const o = { ...g, st, lv, L, endAt: now, mx: v.x }; if (st === 'win') Object.assign(o, LV[lv - 1]); if (st === 'bust') o.bustLv = lv + 1; __fdb.update('lives/E1', { now, cur: { ...c, gift: o, gapUntil: now + 7000 } }); };
      if (g.mode === 'crash') { const reach = Math.min(g.n, Math.floor((now - g.t0) / g.step)), crashT = L >= g.n ? null : g.t0 + L * g.step + g.step * .55;
        if (crashT && now >= crashT) end('bust', L); else if (v.a === 'stop' && reach >= 1) end('win', reach); else if (reach >= g.n && !crashT) end('win', g.n); continue; }
      if (v.a === 'stop') { end(g.lv > 0 ? 'win' : 'none', g.lv); continue; } const nx = g.lv + 1; if (nx > L) end('bust', g.lv); else if (nx >= g.n) end('win', nx); else __fdb.update('lives/E1', { now, cur: { ...c, gift: { ...g, lv: nx, mx: v.x } } }); } }, 120); }, L);
  // 把得標者頁面的 cur 與直播同步資料，搬到旁觀者頁面（模擬雲端同步）
  const bridge = (a, s) => { let on = true, last = ''; (async () => { while (on) { try { const x = await a.evaluate(() => JSON.stringify({ cur: __fdb.get('lives/E1').cur, now: __fdb.get('lives/E1').now, gp: __fdb.get('lives/E1/gplay/P1') || null }));
      if (x !== last) { last = x; await s.evaluate(j => { const o = JSON.parse(j); __fdb.update('lives/E1', { cur: o.cur, now: Date.now() }); if (o.gp) __fdb.set('lives/E1/gplay/P1', o.gp); }, x); } } catch (e) {} await new Promise(r => setTimeout(r, 140)); } })(); return () => { on = false; }; };
  const fire = (p, gift, ms) => p.evaluate(([g, ms]) => { const t = Date.now(); const lvl = [3, 1, 2, 0]; __fdb.update('lives/E1', { now: t, cur: { ...__fdb.get('lives/E1').cur, endsAt: t - 50, gapUntil: t + ms, result: 'sold', gift: { ...g, at: t, ...(g.mode === 'fish' ? { pickBy: t + 25000 } : {}), ...(['cross', 'mines', 'pump', 'crash'].includes(g.mode) ? { st: 'play', lv: 0, n: 4, lvl, by: t + (g.mode === 'crash' ? 3500 + 4 * 2600 + 1500 : 45000), ...(g.mode === 'crash' ? { t0: t + 3500, step: 2600 } : {}) } : {}) } } }); }, [gift, ms]);
  const game = async (mode, gift, ms, play, check, L) => { if (ONLY && !ONLY.includes(mode)) return;
    const W = await open('U2', mode), Sp = await open('U9', mode); if (L != null) await srv(W, L);
    const sw = await rec(W), ss = await rec(Sp); await W.waitForTimeout(700); await fire(W, gift, ms); const stopB = bridge(W, Sp); await W.waitForTimeout(400);
    await play(W, Sp);
    const q = await W.evaluate(() => { const ov = document.querySelector('.gmx'); if (!ov) return null; const cv = ov.querySelector('.gmx-fx'); const emo = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{23F3}]/u.test(ov.innerText); return { emo, dpr: devicePixelRatio, cw: cv && cv.width, ww: cv && cv.clientWidth, glass: getComputedStyle(ov.querySelector('.gmx-lc,.gmx-card,.gmx-rod,.gmx-mach,.gmk-bd,.gmx-sea') || ov).backdropFilter || '', mute: !!ov.querySelector('.gmx-mute') }; });
    const th = async P => P.evaluate(() => { const ov = document.querySelector('.gmx'); if (!ov) return null; return { bg: getComputedStyle(ov).backgroundColor, gs: !!window.gsap, img: [...ov.querySelectorAll('img')].filter(i => i.src.includes('/assets/games/') && i.complete && i.naturalWidth > 0).length, gl: [...ov.querySelectorAll('canvas')].some(c => !!(c.getContext('2d') === null)) }; });
    const tw = await th(W), ts = await th(Sp);
    if (tw && ts) { ok(tw.bg === 'rgb(15, 17, 21)' && ts.bg === 'rgb(15, 17, 21)', mode + '：黑金主題（得標者與旁觀者都套用）'); ok(tw.gs, mode + '：GSAP 已載入'); ok(!tw.gl && !ts.gl, mode + '：沒有 WebGL/3D 畫布'); if (['rain', 'cross', 'mines', 'pump', 'crash'].includes(mode)) ok(tw.img > 0 && ts.img > 0, mode + '：角色用去背圖（得標者 ' + tw.img + ' 張、旁觀者 ' + ts.img + ' 張）'); }
    if (q) { ok(!q.emo, mode + '：畫面裡沒有任何系統 emoji'); ok(q.cw === Math.round(q.ww * q.dpr) && q.dpr === 2, mode + '：特效 Canvas 跟螢幕解析度一樣（' + q.cw + 'px ＝ ' + q.ww + '×' + q.dpr + '）'); ok(q.mute, mode + '：有靜音開關'); }
    await check(W, Sp); stopB(); await sw('gp_' + mode + '_w'); await ss('gp_' + mode + '_s');
    ok(!W.errs.length && !Sp.errs.length, mode + '：沒有 JS 錯誤 ' + W.errs.concat(Sp.errs).join('|')); await W.context().close(); await Sp.context().close(); };
  const txt = (p, s) => p.locator(s).innerText().catch(() => '');
  // 1 禮物雨
  await game('rain', { mode: 'rain', i: 0, k: 'p0', t: '紅皇后 F2', d: 'Anthurium Red Queen F2', ic: 'rq' }, 14000, async (W, S) => { await W.waitForTimeout(1500); for (let i = 0; i < 2; i++) { await W.locator('.gmx-box').click({ force: true }); await W.waitForTimeout(600); }
      ok(/再 1 下/.test(await txt(S, '.gmx-cnt')), '禮物雨：旁觀者看到得標者點了 2 下（「再 1 下！」）'); await S.screenshot({ path: path.join(OUT, 'gp_rain_s.png') }); await W.locator('.gmx-box').click({ force: true }); await W.waitForTimeout(1800); },
    async (W, S) => { ok(/紅皇后 F2/.test(await txt(W, '.gmx-rv')) && /紅皇后 F2/.test(await txt(S, '.gmx-rv')), '禮物雨：兩邊同時打開看到「紅皇后 F2」'); await W.screenshot({ path: path.join(OUT, 'gp_rain_w.png') }); await W.waitForTimeout(2500); });
  // 2 拉霸
  await game('slot', { mode: 'slot', i: 1, k: 'p1', t: '萬象盆 ×3', ic: 'pot', img: 'https://img.test/pot.jpg' }, 16000, async (W, S) => { await W.waitForTimeout(1300); await W.locator('.gmx-lever').click(); await W.waitForTimeout(1200);
      ok(await S.locator('.gmx-strip.spin').count() === 3, '拉霸：得標者拉桿，旁觀者那邊也開始轉'); await S.screenshot({ path: path.join(OUT, 'gp_slot_s.png') });
      for (const k of [2, 0, 1]) { await W.locator('.gmx-stop').nth(k).click(); await W.waitForTimeout(800); } },
    async (W, S) => { await W.waitForTimeout(1200); ok(/萬象盆/.test(await txt(W, '.gmx-rv')) && /萬象盆/.test(await txt(S, '.gmx-rv')), '拉霸：得標者按停的順序（右→左→中）旁觀者照著停，結果一樣'); await W.screenshot({ path: path.join(OUT, 'gp_slot_w.png') }); await W.waitForTimeout(2500); });
  // 3 轉盤
  await game('wheel', { mode: 'wheel', i: 2, k: 'p2', t: '母本側芽', d: '隨機一株', ic: 'pup' }, 16000, async (W, S) => { await W.waitForTimeout(1300); const bb = await W.locator('.gmx-go').boundingBox(); await W.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await W.mouse.down(); await W.waitForTimeout(1000);
      ok(/蓄力中/.test(await txt(S, '.gmx-go')), '轉盤：旁觀者看到「王*明 蓄力中…」'); await S.screenshot({ path: path.join(OUT, 'gp_wheel_s.png') }); await W.mouse.up(); await W.waitForTimeout(6800); },
    async (W, S) => { const ang = p => p.evaluate(() => { const m = getComputedStyle(document.querySelector('.gmx-wheel')).transform.match(/matrix\(([^,]+),([^,]+)/); return m ? Math.round(((Math.atan2(+m[2], +m[1]) * 180 / Math.PI) + 360) % 360) : null; });
      const a1 = await ang(W), a2 = await ang(S); ok(a1 != null && Math.abs(a1 - a2) < 3, '轉盤：兩邊停在同一個角度（' + a1 + '° / ' + a2 + '°）'); ok(/母本側芽/.test(await txt(S, '.gmx-rv')), '轉盤：旁觀者也看到「母本側芽」'); await W.screenshot({ path: path.join(OUT, 'gp_wheel_w.png') }); await W.waitForTimeout(1500); });
  // 4 彈珠台
  await game('plinko', { mode: 'plinko', i: 1, k: 'p1', t: '萬象盆 ×3', ic: 'pot', img: 'https://img.test/pot.jpg' }, 16000, async (W, S) => { await W.waitForTimeout(1300); const bd = await W.locator('.gmk-bd').boundingBox(); await W.mouse.move(bd.x + bd.width * .5, bd.y + 30); await W.mouse.down(); await W.mouse.move(bd.x + bd.width * .25, bd.y + 30, { steps: 8 }); await W.mouse.up(); await W.waitForTimeout(700);
      const x1 = await W.evaluate(() => parseFloat(document.querySelector('.gmk-rb').style.left)), x2 = await S.evaluate(() => parseFloat(document.querySelector('.gmk-rb').style.left)); ok(Math.abs(x1 - x2) < 2, '彈珠台：得標者拖兔子，旁觀者的兔子跟著移動（' + x1.toFixed(0) + '% / ' + x2.toFixed(0) + '%）');
      await W.locator('.gmx-go').click(); await W.waitForTimeout(1200); await S.screenshot({ path: path.join(OUT, 'gp_plinko_s.png') }); await W.waitForTimeout(2800); },
    async (W, S) => { const sl = p => p.evaluate(() => [...document.querySelectorAll('.gmk-s')].findIndex(x => x.classList.contains('got'))); const a = await sl(W), bb = await sl(S);
      ok(a >= 0 && a === bb, '彈珠台：兩邊掉進同一格（第 ' + (a + 1) + ' 格）'); ok(/萬象盆/.test(await txt(W, '.gmx-rv')) && /萬象盆/.test(await txt(S, '.gmx-rv')), '彈珠台：兩邊都拿到「萬象盆 ×3」（彈珠台不會有銘謝惠顧）'); await W.screenshot({ path: path.join(OUT, 'gp_plinko_w.png') }); await W.waitForTimeout(2000); });
  // 5 釣魚
  await game('fish', { mode: 'fish', n: 3, pick: null }, 34000, async (W, S) => { await W.waitForTimeout(2200); await W.locator('.gmx-rod').nth(1).click(); await W.waitForTimeout(600);
      ok(await S.locator('.gmx-rod.sel').count() === 1 && await S.locator('.gm-fish.cast').count() === 1, '釣魚：得標者選碳纖竿，旁觀者看到同一支被選、開始拋竿');
      const R = [{ i: 3, k: 'p3', t: '介質一包', ic: 'mix' }, { i: 0, k: 'p0', t: '紅皇后 F2', d: 'Anthurium Red Queen F2', ic: 'rq' }, { i: 2, k: 'p2', t: '母本側芽', ic: 'pup' }];
      await W.evaluate(R => { const c = __fdb.get('lives/E1').cur; __fdb.update('lives/E1', { now: Date.now(), cur: { ...c, gift: { ...c.gift, ...R[1], pick: 1, all: R }, gapUntil: Date.now() + 12000 } }); }, R); await W.waitForTimeout(700);
      for (let i = 0; i < 4; i++) { if (await W.locator('.gmx-reelb').isVisible()) await W.locator('.gmx-reelb').click({ force: true }); await W.waitForTimeout(150); }
      const m1 = await W.evaluate(() => parseFloat(document.querySelector('.gmx-rm i').style.width)), m2 = await S.evaluate(() => parseFloat(document.querySelector('.gmx-rm i').style.width)); ok(m2 > 30, '釣魚：旁觀者的收線條跟著得標者連點變長（' + m1.toFixed(0) + '% / ' + m2.toFixed(0) + '%）'); await S.screenshot({ path: path.join(OUT, 'gp_fish_s.png') });
      for (let i = 0; i < 5; i++) { if (await W.locator('.gmx-reelb').isVisible()) await W.locator('.gmx-reelb').click({ force: true }); await W.waitForTimeout(150); } await W.waitForTimeout(2200); },
    async (W, S) => { ok(/紅皇后 F2/.test(await txt(W, '.gmx-rv')) && /紅皇后 F2/.test(await txt(S, '.gmx-rv')), '釣魚：兩邊都釣到「紅皇后 F2」，另外兩支也公開'); ok((await W.locator('.gmx-rod em').allInnerTexts()).join() === '介質一包,紅皇后 F2,母本側芽', '釣魚：揭曉另外兩支竿的獎品');  await W.screenshot({ path: path.join(OUT, 'gp_fish_w.png') }); await W.waitForTimeout(2000); });
  // 6 刺蝟過馬路（最多能過 2 關，得標者在第 2 關收手）
  await game('cross', { mode: 'cross' }, 52000, async (W, S) => { await W.waitForTimeout(800); for (let i = 0; i < 2; i++) { await W.locator('.gmx-sg').click(); await W.waitForTimeout(1300); }
      ok(await S.locator('.gmx-lc.ok').count() === 2, '過馬路：旁觀者看到刺蝟過了 2 條車道'); await S.screenshot({ path: path.join(OUT, 'gp_cross_s.png') }); await W.screenshot({ path: path.join(OUT, 'gp_cross_w1.png') });
      await W.locator('.gmx-ss').click(); await W.waitForTimeout(1600); },
    async (W, S) => { ok(/萬象盆/.test(await txt(W, '.gmx-rv')) && /萬象盆/.test(await txt(S, '.gmx-rv')), '過馬路：第 2 關收手 → 兩邊都顯示拿到第 2 關「萬象盆 ×3」'); await W.screenshot({ path: path.join(OUT, 'gp_cross_w.png') }); await W.waitForTimeout(2000); }, 2);
  // 7 刺蝟過馬路（貪心爆掉）
  await game('cross', { mode: 'cross' }, 52000, async (W, S) => { await W.waitForTimeout(800); for (let i = 0; i < 2; i++) { await W.locator('.gmx-sg').click(); await W.waitForTimeout(1300); } await W.waitForTimeout(1500); },
    async (W, S) => { ok(/爆掉了/.test(await txt(W, '.gmx-rv')) && /爆掉了/.test(await txt(S, '.gmx-rv')) && await S.locator('.gmc-hog.splat').count() === 1, '過馬路：第 2 關被車撞 → 兩邊都看到爆掉、沒有獎品'); await W.screenshot({ path: path.join(OUT, 'gp_cross_bust.png') }); await W.waitForTimeout(1500); }, 1).catch(e => ok(false, 'cross bust ' + e.message));
  // 8 松鼠挖寶
  await game('mines', { mode: 'mines' }, 52000, async (W, S) => { await W.waitForTimeout(800); for (const i of [5, 10]) { await W.locator('.gmm-c').nth(i).click(); await W.waitForTimeout(1200); }
      ok(await S.locator('.gmm-c.ok').count() === 2 && await S.locator('.gmm-c').nth(5).evaluate(e => e.classList.contains('ok')), '挖寶：旁觀者看到同樣兩個土堆挖出橡實'); await S.screenshot({ path: path.join(OUT, 'gp_mines_s.png') });
      await W.locator('.gmm-c').nth(14).click(); await W.waitForTimeout(1800); },
    async (W, S) => { ok(/爆掉了/.test(await txt(S, '.gmx-rv')) && await S.locator('.gmm-c').nth(14).evaluate(e => e.classList.contains('bad')), '挖寶：第 3 次挖到蛇 → 旁觀者也在同一格看到蛇'); await W.screenshot({ path: path.join(OUT, 'gp_mines_w.png') }); await W.waitForTimeout(1500); }, 2);
  // 9 熊貓吹氣球（全破）
  await game('pump', { mode: 'pump' }, 52000, async (W, S) => { await W.waitForTimeout(800); for (let i = 0; i < 3; i++) { await W.locator('.gmx-sg').click(); await W.waitForTimeout(1200); }
      await S.screenshot({ path: path.join(OUT, 'gp_pump_s.png') }); await W.locator('.gmx-sg').click(); await W.waitForTimeout(1800); },
    async (W, S) => { ok(/全破/.test(await txt(W, '.gmx-rv')) && /紅皇后/.test(await txt(S, '.gmx-rv')), '吹氣球：4 關全過 → 拿最大獎「紅皇后 F2」，旁觀者同步'); await W.screenshot({ path: path.join(OUT, 'gp_pump_w.png') }); await W.waitForTimeout(2000); }, 4);
  // 10 青蛙開飛機（最多到第 2 關；得標者第 1 關後跳傘）
  await game('crash', { mode: 'crash' }, 22000, async (W, S) => { await W.waitForTimeout(3600 + 2600 + 500); await W.locator('.gmf-jb').click(); await S.screenshot({ path: path.join(OUT, 'gp_crash_s.png') }); await W.waitForTimeout(2200); },
    async (W, S) => { ok(/介質/.test(await txt(W, '.gmx-rv')) && /介質/.test(await txt(S, '.gmx-rv')), '開飛機：第 1 關後跳傘 → 拿第 1 關「介質一包」，旁觀者同步'); await W.screenshot({ path: path.join(OUT, 'gp_crash_w.png') }); await W.waitForTimeout(2000); }, 2);
  await game('crash', { mode: 'crash' }, 22000, async (W, S) => { await W.waitForTimeout(3600 + 2600 * 1.6 + 1500); },
    async (W, S) => { ok(/爆掉了/.test(await txt(W, '.gmx-rv')) && /爆掉了/.test(await txt(S, '.gmx-rv')), '開飛機：一直不跳 → 飛機爆炸，兩邊都看到沒有獎品'); await W.screenshot({ path: path.join(OUT, 'gp_crash_bust.png') }); await W.waitForTimeout(1500); }, 1).catch(e => ok(false, 'crash bust ' + e.message));
  console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
