// 模擬拍賣會（前台）：列表看不到、拿連結進得去、模擬提示、站長「立即開始」不用集合、一般人沒有按鈕
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const pl = code => ({ code, species: 'Anthurium warocqueanum', kind: 'seedling', status: 'available', price: 1000, createdAt: iso(now - 1e7), photoCount: 1, shop: 'S1' });
const GR = { on: true, by: 'S1', games: ['rain', 'slot'], prizes: [{ t: 'Apple AirPods 5', ic: 'box', x: '3 倍' }], nil: false, txt: '每一件得標都會觸發小遊戲' };
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'profiles/U2': { name: '王小明', phoneVerified: true }, 'profiles/S1': { name: 'SlowLeaf', phoneVerified: true },
  'shops/S1/plants/A1': pl('AN-SWL-00501'), 'shops/S1/plants/A2': pl('AN-SWL-00502'),
  'lives/R1': { title: '跨年夜｜必中小遊戲拍賣會', phase: 'reg', regOpen: true, startAt: now + 3 * 864e5, dur: 60, snipe: 10, gr: GR, createdAt: now - 1e6 },
  'lives/SIM': { title: '模擬｜跨年夜拍賣會', sim: true, hidden: true, phase: 'wait', ordered: true, bcast: 1, startAt: now + 7 * 864e5, gather: 0, dur: 60, snipe: 10, gr: GR, createdAt: now },
  'lives/SIM/lots/A1': { pid: 'A1', shop: 'S1', code: 'AN-SWL-00501', start: 1, ord: 1, status: 'ok', sim: true, at: 1 }, 'lives/SIM/lots/A2': { pid: 'A2', shop: 'S1', code: 'AN-SWL-00502', start: 1, ord: 2, status: 'ok', sim: true, at: 2 } };
async function run(b, me, admin) { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); } catch (e) {} window.confirm = () => true; new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me, admin, names: { U2: '王小明', S1: 'SlowLeaf' }, docs });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); return { ctx, p, errs }; }
(async () => { const b = await chromium.launch();
  // 一般會員
  { const { ctx, p, errs } = await run(b, 'U2', false);
    await p.goto('http://localhost:8767/#/raffle'); await p.waitForTimeout(3000); const t = await p.locator('body').innerText();
    ok(!/模擬｜跨年夜/.test(t), '限時／活動頁看不到模擬場');
    await p.goto('http://localhost:8767/#/live/next'); await p.waitForTimeout(2500); ok(!/live\/SIM/.test(p.url()), '「下一場拍賣會」不會導到模擬場（→ ' + p.url().split('#')[1] + '）');
    await p.goto('http://localhost:8767/#/live/SIM'); await p.waitForTimeout(3000);
    ok(await p.locator('.lv-sim').count() === 1 && /不會成立訂單/.test(await p.locator('.lv-sim').innerText()), '拿連結進得去，看到模擬提示');
    ok(await p.locator('.lv-sim-go').count() === 0, '一般會員沒有「立即開始」');
    ok(/🧪 模擬/.test(await p.locator('.lv-tt small').innerText()), '標題下方標「🧪 模擬」');
    ok(!errs.length, '沒有錯誤 ' + errs.join(' | ')); await ctx.close(); }
  // 站長
  { const { ctx, p, errs } = await run(b, 'S1', true);
    await p.goto('http://localhost:8767/#/live/SIM'); await p.waitForTimeout(3000);
    ok(await p.locator('.lv-inv', { hasText: '推播' }).count() === 0, '模擬場沒有「推播給所有人」按鈕');
    await p.screenshot({ path: path.join(__dirname, 'out/lv_sim_admin.png') });
    const go = p.locator('.lv-sim-go'); ok(await go.count() === 1 && /立即開始/.test(await go.innerText()), '站長看到「▶ 立即開始（不用集合）」');
    await go.click(); await p.waitForTimeout(800);
    const st = await p.evaluate(() => { const keys = [...__fdb.store.keys()]; return { e: __fdb.get('lives/SIM'), ticks: keys.filter(k => k.startsWith('liveTick/')).length }; });
    if (st) { ok(Math.abs(st.e.startAt - Date.now()) < 5000 && st.e.gather === 0 && st.e.phase === 'reg', '按下去：開場時間＝現在、集合 0 分鐘'); ok(st.ticks >= 1, '立刻通知伺服器推進'); }
    else ok(false, '讀不到假資料庫');
    ok(!errs.length, '沒有錯誤 ' + errs.join(' | ')); await ctx.close(); }
  await b.close(); console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })();
