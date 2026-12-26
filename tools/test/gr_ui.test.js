// 禮物雨（畫面）：規則說明、印章只在有機會的拍品、得標中獎動畫、訂單顯示禮物
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const IM = ['_pv/03de058e-1923.jpeg', '_pv/5243e728-568.jpeg', '_pv/86a8b0da-IMG_7446.jpeg', '_pv/1bad4a75-IMG_7405.jpeg'];
const pl = (code, sh, i, o = {}) => ({ code, species: 'Anthurium Red Queen', cultivar: 'F2 Equator', kind: 'seedling', status: 'available', createdAt: iso(now), shop: sh, thumb: IM[i], coverThumb: IM[i], media: [{ type: 'image', url: IM[i] }], ...o });
const base = () => ({ 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'shops/S2': { name: 'Ark.garden', owner: 'S2' }, 'site/sellers': { approved: { S1: { at: 1 }, S2: { at: 1 } } }, 'profiles/U2': { name: '王小明', phoneVerified: true },
  'shops/S1/plants/P1': pl('AN-SWL-00601', 'S1', 2), 'shops/S1/plants/P2': pl('AN-SWL-00602', 'S1', 0), 'shops/S2/plants/Q1': pl('AN-ARK-00011', 'S2', 1),
  'lives/E1/lots/P1': { pid: 'P1', shop: 'S1', code: 'AN-SWL-00601', name: 'Red Queen F2', start: 1000, ord: 1, status: 'ok', at: now }, 'lives/E1/lots/P2': { pid: 'P2', shop: 'S1', code: 'AN-SWL-00602', start: 1000, ord: 2, status: 'ok', at: now },
  'lives/E1/lots/Q1': { pid: 'Q1', shop: 'S2', code: 'AN-ARK-00011', start: 1000, ord: 3, status: 'ok', at: now } });
const evBase = { title: '聖誕夜｜禮物雨拍賣會', dur: 60, snipe: 10, gr: { on: true, by: 'S1' } };
(async () => { const b = await chromium.launch();
  const open = async (me, hash, docs, vp) => { const ctx = await b.newContext({ viewport: vp || { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me, names: { S1: 'SlowLeaf', S2: 'Ark.garden', U2: '王小明', U3: '林小姐' }, docs });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/' + hash); await p.waitForTimeout(3800); return p; };
  // 1. 開場前：規則、拍品印章
  let D = base(); D['lives/E1'] = { ...evBase, phase: 'reg', regOpen: true, startAt: now + 864e5 };
  let p = await open('U2', '#/live/E1', D);
  const rule = await p.locator('.gr-rule').innerText().catch(() => ''); ok(/保證是花燭/.test(rule) && /紅皇后 F2/.test(rule) && /母本側芽/.test(rule) && !/%/.test(rule), '開場前：禮物雨說明（不寫機率）');
  await p.screenshot({ path: path.join(OUT, 'gr_01_idle.png') });
  await p.click('.lv-idb button'); await p.waitForTimeout(700);
  const st = await p.evaluate(() => [...document.querySelectorAll('.lv-lt')].map(x => !!x.querySelector('.grs')));
  ok(st.join() === 'true,true,false', '拍賣順序：SlowLeaf 的 2 件有「禮物雨機會」印章、別家的沒有 → ' + st.join());
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.grs')).animationName.includes('grsWob')), '印章是動態的');
  await p.screenshot({ path: path.join(OUT, 'gr_02_lots.png') }); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 2. 拍賣中：舞台有印章；別家沒有
  D = base(); D['lives/E1'] = { ...evBase, phase: 'on', startAt: now - 6e4, now, cur: { lid: 'P1', pid: 'P1', shop: 'S1', i: 0, start: 1000, top: { uid: 'U3', amt: 6800, at: now }, n: 4, startedAt: now - 3e4, previewUntil: now - 2e4, endsAt: now + 4e4, code: 'AN-SWL-00601' } };
  D['lives/E1/lots/P1'].status = 'live';
  p = await open('U2', '#/live/E1', D); ok(await p.locator('.lv-stage > .grs').isVisible(), '拍賣中：拍品照片右上角有印章');
  await p.screenshot({ path: path.join(OUT, 'gr_03_live.png') });
  await p.evaluate(n => __fdb.update('lives/E1', { now: n + 1, cur: { lid: 'Q1', pid: 'Q1', shop: 'S2', i: 2, start: 1000, top: null, n: 0, startedAt: n, previewUntil: n - 1, endsAt: n + 4e4, code: 'AN-ARK-00011' } }), now); await p.waitForTimeout(800);
  ok(!(await p.locator('.lv-stage > .grs').count()), '別家的拍品：沒有印章'); await p.context().close();
  // 3. 得標中獎：我得標 → 動畫
  D = base(); D['lives/E1'] = { ...evBase, phase: 'on', startAt: now - 6e4, now, cur: { lid: 'P1', pid: 'P1', shop: 'S1', i: 0, start: 1000, top: { uid: 'U2', amt: 6800, at: now }, n: 4, startedAt: now - 3e4, previewUntil: now - 2e4, endsAt: now + 3000, code: 'AN-SWL-00601' } }; D['lives/E1/lots/P1'].status = 'live';
  p = await open('U2', '#/live/E1', D); await p.waitForTimeout(800);
  const cdp = await p.context().newCDPSession(p); const frames = []; cdp.on('Page.screencastFrame', async f => { frames.push({ d: f.data, t: f.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
  await p.waitForTimeout(2600);
  await p.evaluate(() => { const t = Date.now(); __fdb.update('lives/E1', { now: t, cur: { ...__fdb.get('lives/E1').cur, endsAt: t - 100, gapUntil: t + 12000, result: 'sold', gift: { k: 'rq', t: '紅皇后 F2', d: 'Anthurium Red Queen F2', at: t } } }); });
  await p.waitForTimeout(500); ok(await p.locator('.grx').isVisible(), '中獎：跳出禮物雨動畫');
  await p.waitForTimeout(800); await p.screenshot({ path: path.join(OUT, 'gr_04_drop.png') });
  await p.waitForTimeout(700); ok(await p.evaluate(() => document.querySelector('.grx').classList.contains('hit')) && /被禮物砸到了/.test(await p.locator('.grx-hit').innerText()), '禮物砸下來：「你 被禮物砸到了！」');
  await p.screenshot({ path: path.join(OUT, 'gr_05_hit.png') });
  for (let i = 0; i < 3; i++) { await p.locator('.gmx-box').click({ force: true }); await p.waitForTimeout(250); } await p.waitForTimeout(900); ok(await p.evaluate(() => document.querySelector('.grx').classList.contains('reveal')), '禮物打開發光 → 跳出獎品');
  const pz = await p.locator('.gmx-rv').innerText(); ok(/紅皇后 F2/.test(pz) && /送給你/.test(pz), '獎品：紅皇后 F2・送給你 → ' + pz.replace(/\n/g, ' / '));
  ok(await p.locator('.gmx-rv .gri svg').count() === 1, '獎品有圖示');
  await p.screenshot({ path: path.join(OUT, 'gr_06_reveal.png') }); await p.waitForTimeout(7000);
  ok(!(await p.locator('.grx').count()), '動畫自己關掉');
  ok(/彩蛋：紅皇后 F2/.test(await p.locator('.lv-res').innerText().catch(() => '')), '成交畫面寫上禮物');
  await cdp.send('Page.stopScreencast'); fs.writeFileSync(path.join(OUT, 'gr_frames.json'), JSON.stringify(frames.map(f => ({ t: f.t, d: f.d }))));
  ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 4. 旁觀者：看到別人被砸
  D['lives/E1'].cur = { ...D['lives/E1'].cur, top: { uid: 'U3', amt: 6800 }, endsAt: now - 100, gapUntil: now + 12000, result: 'sold', gift: { k: 'sd', t: '花燭實生小苗' } };
  D['lives/E1'].cur.gapUntil = Date.now() + 16000; p = await open('U9', '#/live/E1', D); console.log('dbg', await p.evaluate(() => [!!document.querySelector('.grx'), document.querySelector('.lv-res')?.innerText])); await p.waitForTimeout(3200); const pz2 = await p.locator('.gmx-rv').innerText().catch(() => ''); ok(/花燭實生小苗/.test(pz2) && /送給/.test(pz2) && !/送給你/.test(pz2), '旁觀者也看得到：送給 林*姐');
  await p.context().close();
  // 5. 訂單
  D = base(); D['lives/E1'] = { ...evBase, phase: 'done' }; D['shops/S1/orders/lv-E1-U2'] = { buyer: 'U2', items: ['P1'], prices: { P1: 6800 }, total: 6800, status: 'confirmed', src: 'live', liveId: 'E1', at: now, note: '聖誕夜 得標 1 件＋🎁', gifts: [{ lid: 'P1', pid: 'P1', k: 'rq', t: '紅皇后 F2', d: 'Anthurium Red Queen F2' }] };
  D['social/U2'] = { orders: { 'lv-E1-U2': { seller: 'S1', items: ['P1'], total: 6800, at: now, src: 'live' } } };
  p = await open('U2', '#/me/orders', D); await p.waitForTimeout(800);
  const row = await p.locator('.or').first().innerText().catch(() => ''); ok(/🎁 紅皇后 F2/.test(row), '我的訂單列表：看得到＋🎁 紅皇后 F2');
  await p.locator('.or').first().click(); await p.waitForTimeout(900);
  const det = await p.evaluate(() => document.querySelector('.od2-info')?.innerText || ''); ok(/得標彩蛋 1 份/.test(det) && /紅皇后 F2/.test(det) && /一起寄出/.test(det), '訂單內容：禮物區塊（免費、一起寄出）');
  await p.evaluate(() => document.querySelector('.gr-ord')?.scrollIntoView({ block: 'center' })); await p.screenshot({ path: path.join(OUT, 'gr_07_order.png') });
  ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
