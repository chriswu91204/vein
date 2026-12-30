// 觸發小遊戲開場：觸發 → 輪盤跳格子停在這次的遊戲 → 玩法教學（實機影片＋步驟輪播）→ 3、2、1 → 進遊戲；釣魚選完竿後成交列文字會跟著更新
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const IM = '_pv/03de058e-1923.jpeg';
const GAMES = ['rain', 'slot', 'wheel', 'plinko', 'fish', 'cross', 'mines', 'pump'];
const PR = [{ t: 'Apple AirPods 5', ic: 'box', x: '3 倍' }, { t: '隨機花燭小苗', ic: 'sd', x: '5 倍' }, { t: '科培基 1 顆', ic: 'box' }];
const docs = () => ({ 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'profiles/U2': { name: '王小明', phoneVerified: true },
  'shops/S1/plants/P1': { code: 'AN-SWL-00601', species: 'Anthurium Red Queen', kind: 'seedling', status: 'available', createdAt: iso(now), shop: 'S1', thumb: IM, coverThumb: IM, media: [{ type: 'image', url: IM }] },
  'lives/E1/lots/P1': { pid: 'P1', shop: 'S1', code: 'AN-SWL-00601', name: 'Red Queen F2', start: 1000, ord: 1, status: 'sold', at: now },
  'lives/E1': { title: '跨年夜｜必中小遊戲拍賣會', dur: 60, snipe: 10, phase: 'on', startAt: now - 6e4, now, gr: { on: true, by: 'S1', games: GAMES, prizes: PR, nil: false },
    cur: { lid: 'P1', pid: 'P1', shop: 'S1', i: 0, start: 1000, top: { uid: 'U2', amt: 6800, at: now }, n: 4, startedAt: now - 7e4, previewUntil: now - 6e4, endsAt: now - 1000, code: 'AN-SWL-00601', result: 'sold', gapUntil: now + 6e4 } } });
(async () => { const b = await chromium.launch();
  const open = async me => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); localStorage.setItem('vein.sfx', '0'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me, names: { S1: 'SlowLeaf', U2: '王小明' }, docs: docs() });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/#/live/E1'); await p.waitForTimeout(3500); return p; };
  for (const [me, mode] of [['U2', 'pump'], ['U3', 'slot']]) {
    const p = await open(me); const t0 = await p.evaluate(m => { const t = Date.now(); const c = __fdb.get('lives/E1').cur; const gift = m === 'pump' ? { mode: 'pump', st: 'play', lv: 0, n: 3, lvl: [2, 1, 0], by: t + 11000 + 45000, at: t, go: t + 11000 } : { mode: 'slot', i: 1, k: 'p1', t: '隨機花燭小苗', ic: 'sd', at: t, go: t + 11000 };
      __fdb.update('lives/E1', { now: t, cur: { ...c, gift, gapUntil: t + 11000 + 50000 } }); return t; }, mode);
    const at = ms => p.waitForTimeout(Math.max(0, t0 + ms - Date.now()));
    const tag = (me === 'U2' ? '得標者' : '旁觀者') + '・' + mode + '：';
    await at(700); ok(await p.locator('.gm-intro .gmi-hit').isVisible() && /觸發小遊戲/.test(await p.locator('.gmi-hit').innerText()), tag + '先跳出「觸發小遊戲！」');
    ok(await p.locator('.gmx:not(.gm-intro)').count() === 0, tag + '還沒直接進遊戲');
    ok(/觸發小遊戲！抽遊戲中/.test(await p.locator('.gr-won').innerText().catch(() => '')), tag + '成交列寫「觸發小遊戲！抽遊戲中…」');
    await p.screenshot({ path: path.join(OUT, `gi_${mode}_1.png`) });
    await at(2900); ok(await p.locator('.gmi-spin').isVisible() && await p.locator('.gmi-t').count() === 8 && await p.locator('.gmi-t.lit').count() === 1, tag + '輪盤：8 種遊戲，一格一格跳');
    const seq = []; for (let i = 0; i < 6; i++) { seq.push(await p.evaluate(() => [...document.querySelectorAll('.gmi-t')].findIndex(x => x.classList.contains('lit')))); await p.waitForTimeout(90); }
    ok(new Set(seq).size >= 2, tag + '輪盤一直跳（' + seq.join(',') + '）'); await p.screenshot({ path: path.join(OUT, `gi_${mode}_2.png`) });
    await at(5100); const win = await p.evaluate(() => { const T = [...document.querySelectorAll('.gmi-t')]; const k = T.findIndex(x => x.classList.contains('win')); return k >= 0 ? T[k].innerText : ''; });
    ok(win === ({ pump: '吹氣球', slot: '拉霸' })[mode], tag + '輪盤停在這次的遊戲：' + win); await p.screenshot({ path: path.join(OUT, `gi_${mode}_3.png`) });
    await at(7600); ok(await p.locator('.gmi-tut').isVisible() && await p.locator('.gmi-st').count() === 3 && await p.locator('.gmi-vid video').count() === 1, tag + '玩法教學：實機影片＋3 個步驟');
    const on1 = await p.evaluate(() => [...document.querySelectorAll('.gmi-st')].findIndex(x => x.classList.contains('on'))); await p.waitForTimeout(1600); const on2 = await p.evaluate(() => [...document.querySelectorAll('.gmi-st')].findIndex(x => x.classList.contains('on')));
    ok(on2 > on1, tag + '步驟會輪播（' + on1 + '→' + on2 + '）'); ok(/時間到|一起看/.test(await p.locator('.gmi-note').innerText()), tag + '說明時間到會怎樣：' + await p.locator('.gmi-note').innerText());
    await p.screenshot({ path: path.join(OUT, `gi_${mode}_4.png`) });
    await at(9300); ok(await p.locator('.gmi-cd').isVisible(), tag + '最後 3 秒倒數'); await p.screenshot({ path: path.join(OUT, `gi_${mode}_5.png`) });
    await at(12500); ok(await p.locator('.gm-intro').count() === 0 && await p.locator('.gm-' + mode).count() === 1, tag + '倒數完進入遊戲'); await p.screenshot({ path: path.join(OUT, `gi_${mode}_6.png`) });
    ok(!p.errs.length, tag + '沒有錯誤 ' + p.errs.join(' | ')); await p.context().close(); }
  // 釣魚：選完竿後，成交列不再寫「正在選釣竿」
  { const p = await open('U3'); await p.evaluate(() => { const t = Date.now(); const c = __fdb.get('lives/E1').cur; __fdb.update('lives/E1', { now: t, cur: { ...c, gift: { mode: 'fish', n: 3, pickBy: t + 20000, pick: null, at: t - 12000, go: t - 1000 }, gapUntil: t + 30000 } }); });
    await p.waitForTimeout(1200); ok(/正在選釣竿/.test(await p.locator('.gr-won').innerText()), '釣魚：還沒選 → 「正在選釣竿…」');
    await p.evaluate(() => { const t = Date.now(); const c = __fdb.get('lives/E1').cur; __fdb.update('lives/E1', { now: t, cur: { ...c, gift: { ...c.gift, pick: 1, t: '隨機花燭小苗', ic: 'sd', k: 'p1', i: 1, all: [{ t: '科培基 1 顆' }, { t: '隨機花燭小苗' }, { t: '科培基 1 顆' }], pickedAt: t }, gapUntil: t + 16000 } }); });
    await p.waitForTimeout(900); const w = await p.locator('.gr-won').innerText(); ok(!/正在選釣竿/.test(w) && /隨機花燭小苗/.test(w), '釣魚：選完竿 → 成交列馬上更新成「彩蛋：隨機花燭小苗」');
    ok(!p.errs.length, '沒有錯誤 ' + p.errs.join(' | ')); await p.context().close(); }
  await b.close(); console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })();
