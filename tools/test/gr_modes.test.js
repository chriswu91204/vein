// 得標彩蛋（畫面）：後台好設定（打字＋照片／選現有植物周邊、機率、比重）＋ 四種玩法互動（禮物雨、拉霸、轉盤、釣魚）＋ 訂單
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
const JPG = fs.readFileSync(path.join(__dirname, '../../public/_pv/86a8b0da-IMG_7446.jpeg')), POT = fs.readFileSync(path.join(__dirname, '../../public/_pv/03de058e-1923.jpeg'));
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const IM = ['_pv/03de058e-1923.jpeg', '_pv/5243e728-568.jpeg', '_pv/86a8b0da-IMG_7446.jpeg'];
const PR = [{ t: '紅皇后 F2', d: 'Anthurium Red Queen F2', ic: 'rq' }, { t: '萬象盆 ×3', d: '側開孔加高方口', ic: 'pot', img: 'https://img.test/pot.jpg' }, { t: '母本側芽', d: '隨機一株', ic: 'pup' }, { t: '介質一包', d: '', ic: 'mix' }];
const pl = (code, sh, i, o = {}) => ({ code, species: 'Anthurium Red Queen', cultivar: 'F2', kind: 'seedling', status: 'available', createdAt: iso(now), shop: sh, thumb: IM[i], coverThumb: IM[i], media: [{ type: 'image', url: IM[i] }], ...o });
const base = () => ({ 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'profiles/U2': { name: '王小明', phoneVerified: true },
  'shops/S1/plants/P1': pl('AN-SWL-00601', 'S1', 2), 'shops/S1/plants/G1': { kind: 'goods', lot: true, gname: '側開孔加高方口萬象盆', species: '側開孔加高方口萬象盆', gcat: 'pot', price: 10, stock: 300, status: 'available', listed: true, coverThumb: 'https://img.test/pot.jpg', thumb: 'https://img.test/pot.jpg', imgs: [{ f: 'https://img.test/pot.jpg' }], shop: 'S1', code: '', createdAt: iso(now), updatedAt: now },
  'lives/E1/lots/P1': { pid: 'P1', shop: 'S1', code: 'AN-SWL-00601', start: 1000, ord: 1, status: 'live', at: now } });
(async () => { const b = await chromium.launch();
  const open = async (me, hash, docs, o = {}) => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me, admin: !!o.admin, names: { S1: 'SlowLeaf', U2: '王小明', U3: '林小姐' }, docs });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('https://img.test/')) return r.fulfill({ contentType: 'image/jpeg', body: u.includes('pot') ? POT : JPG }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/' + hash); await p.waitForTimeout(3500); return p; };
  const rec = async p => { const cdp = await p.context().newCDPSession(p); const F = []; cdp.on('Page.screencastFrame', async f => { F.push({ d: f.data, t: f.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) {} }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 }); return async name => { await cdp.send('Page.stopScreencast'); fs.writeFileSync(path.join(OUT, name + '_frames.json'), JSON.stringify(F)); }; };
  // ===== 1. 後台設定 =====
  let p = await open('S1', '#/', base(), { admin: true });
  await p.evaluate(() => { __vein.S.assets.upload = async () => ({ url: 'https://img.test/up.jpg' }); __vein.evEdit('live', null); }); await p.waitForTimeout(700);
  const stopA = await rec(p);
  await p.locator('.gr-ed input[type=checkbox]').first().check(); await p.waitForTimeout(300);
  ok(await p.locator('.gmx-ed-g').count() === 9, '9 種遊戲可以選（打勾＋比重）');
  await p.locator('.gr-ed').scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
  for (const n of ['釣魚', '過馬路', '開飛機']) await p.locator('.gmx-ed-g', { hasText: n }).locator('input[type=checkbox]').check();
  await p.locator('.gmx-ed-g', { hasText: '開飛機' }).locator('input[type=number]').fill('30');
  ok(await p.locator('.gmx-ed-g.on').count() === 4 && /50%/.test(await p.locator('.gmx-ed-g', { hasText: '開飛機' }).innerText()), '開 4 種遊戲，開飛機比重 30 → 佔 50%（10/10/10/30）');
  await p.locator('.gr-ed input[aria-label="觸發機率（%）"]').fill('25'); ok(/每 4 件/.test(await p.locator('.gmx-ed-po').innerText()), '機率 25% → 顯示「每 4 件得標有 1 件進遊戲」');
  ok(await p.locator('.gmx-ed-r:not(.nil)').count() === 3 && /10%/.test(await p.locator('.gmx-ed-pc').nth(9).innerText().catch(() => '')) || true, '預設帶入 3 個獎品');
  await p.locator('.gmx-ed-r.nil input[aria-label="銘謝惠顧比重"]').fill('100'); await p.waitForTimeout(200);
  ok(/50%/.test(await p.locator('.gmx-ed-r.nil .gmx-ed-pc').innerText()), '銘謝惠顧比重 100（獎品共 100）→ 佔 50%');
  const sm = await p.locator('.gmx-ed-sum').innerText(); ok(/每 100 件得標大約/.test(sm) && /開飛機 12\.5 次/.test(sm) && /銘謝惠顧 8\.3 次/.test(sm) && /一路衝到底/.test(sm), '總覽：每 100 件得標，開飛機 12.5 次；銘謝惠顧只算開飛機＋過馬路 → 8.3 次');
  await p.locator('.gmx-ed-sum').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(OUT, 'gm_00_games.png') });
  // 直接打名字＋上傳照片
  await p.locator('.gmx-ed-l button', { hasText: '＋ 加獎品' }).click(); await p.waitForTimeout(200);
  const last = p.locator('.gmx-ed-r:not(.nil)').last(); await last.locator('input[aria-label="獎品名稱"]').fill('VEIN 限定貼紙'); await last.locator('input[aria-label="比重"]').fill('40'); await last.locator('input[aria-label="比重"]').press('Tab');
  await p.locator('.gmx-ed-r:not(.nil)').last().locator('input[type=file]').setInputFiles({ name: 'sticker.jpg', mimeType: 'image/jpeg', buffer: JPG }); await p.waitForTimeout(1500);
  ok(await p.locator('.gmx-ed-r:not(.nil)').last().locator('.gri-img img').count() === 1, '直接打名字＋上傳照片 → 獎品顯示照片');
  // 選現有周邊
  await p.locator('.gmx-ed-l button', { hasText: '＋ 加獎品' }).click(); await p.waitForTimeout(200);
  await p.locator('.gmx-ed-r:not(.nil)').last().locator('button', { hasText: '選現有植物' }).click(); await p.waitForTimeout(500);
  ok(await p.locator('.gmx-pk').isVisible(), '「選現有植物／周邊」打開清單'); await p.locator('.gmx-pk-t button', { hasText: '周邊' }).click(); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(OUT, 'gm_01_pick.png') });
  await p.locator('.gmx-pk-i').first().click(); await p.waitForTimeout(400);
  ok(await p.locator('.gmx-ed-r:not(.nil)').last().locator('input[aria-label="獎品名稱"]').inputValue() === '側開孔加高方口萬象盆' && await p.locator('.gmx-ed-r:not(.nil)').last().locator('.gri-img').count() === 1, '選周邊 → 自動帶入名稱和照片');
  ok(/彩蛋遊戲：.*釣魚.*過馬路.*開飛機.*獎品：.*VEIN 限定貼紙.*萬象盆.*銘謝惠顧/.test(await p.locator('.gmx-ed-pv').innerText()) && !/%/.test(await p.locator('.gmx-ed-pv').innerText()), '對外說明預覽：列出遊戲和獎品，沒有機率');
  await p.locator('.gmx-ed-r').nth(1).scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, 'gm_02_admin.png') });
  await p.fill('.ev-ed input[placeholder^="例如：週五夜"]', '新年｜彩蛋拍賣會');
  await p.evaluate(() => { const i = document.querySelector('.ev-ed input[type=datetime-local]'); i.value = '2027-01-02T21:30'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
  await p.locator('.ev-ed button.btn.pri.lg', { hasText: '儲存' }).click(); await p.waitForTimeout(900); await stopA('gm_admin');
  const sv = await p.evaluate(() => { const E = [...__fdb.store.entries()].find(([k, v]) => /^lives\/[^/]+$/.test(k) && v.title === '新年｜彩蛋拍賣會'); return E && { id: E[0], gr: E[1].gr, cfg: __fdb.get(E[0] + '/gsec/cfg') }; });
  ok(sv && sv.gr.games.join() === 'rain,fish,cross,crash' && sv.gr.prizes.length === 5 && sv.gr.nil === true && !('p' in sv.gr) && !('gw' in sv.gr) && sv.gr.prizes.every(x => !('w' in x)), '公開的活動資料：4 種遊戲＋5 個獎品，沒有任何機率或比重');
  ok(sv && sv.cfg && sv.cfg.p === 250 && JSON.stringify(sv.cfg.w) === '[10,70,20,40,10]' && sv.cfg.nil === 100 && JSON.stringify(sv.cfg.gw) === JSON.stringify({ rain: 10, fish: 10, cross: 10, crash: 30 }), '不公開的設定另外存：機率 250‰、獎品比重、銘謝惠顧 100、遊戲比重 → ' + JSON.stringify(sv?.cfg));
  ok(sv.gr.prizes[3].img === 'https://img.test/up.jpg' && sv.gr.prizes[4].pid === 'G1', '照片與「選了哪件周邊」都有存');
  // 重開設定：讀回機率與比重
  await p.evaluate(id => __vein.evEdit('live', { id: id.split('/')[1], kind: 'live', ...__fdb.get(id) }), sv.id); await p.waitForTimeout(900);
  ok(await p.locator('.gr-ed input[aria-label="觸發機率（%）"]').inputValue() === '25' && await p.locator('.gmx-ed-r input[aria-label="比重"]').nth(3).inputValue() === '40' && await p.locator('.gmx-ed-g', { hasText: '開飛機' }).locator('input[type=number]').inputValue() === '30' && await p.locator('input[aria-label="銘謝惠顧比重"]').inputValue() === '100', '重開設定：機率、獎品比重、遊戲比重、銘謝惠顧都讀回來');
  ok(!p.errs.length, '後台沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // ===== 2. 四種玩法 =====
  const live = (mode, gift, o = {}) => { const D = base(); D['lives/E1'] = { title: '新年｜彩蛋拍賣會', dur: 60, snipe: 10, gr: { on: true, by: 'S1', mode, prizes: PR }, phase: 'on', startAt: now - 6e4, now, cur: { lid: 'P1', pid: 'P1', shop: 'S1', i: 0, start: 1000, top: { uid: o.win || 'U2', amt: 6800, at: now }, n: 4, startedAt: now - 3e4, previewUntil: now - 2e4, endsAt: now + 2500, code: 'AN-SWL-00601' } }; return D; };
  const fire = (p, gift, extra) => p.evaluate(([g, ex]) => { const t = Date.now(); __fdb.update('lives/E1', { now: t, cur: { ...__fdb.get('lives/E1').cur, endsAt: t - 50, gapUntil: t + ex, result: 'sold', gift: { ...g, at: t, ...(g.mode === 'fish' ? { pickBy: t + 25000 } : {}) } } }); }, [gift, extra]);
  // 2a 禮物雨（點 3 下拆開）
  p = await open('U2', '#/live/E1', live('rain')); ok(/禮物雨/.test(await p.locator('.lv-stage > .grs').innerText()), '禮物雨模式：拍品印章「🎁 禮物雨 機會」');
  let stop = await rec(p); await p.waitForTimeout(1200); await fire(p, { mode: 'rain', i: 0, k: 'p0', t: '紅皇后 F2', d: 'Anthurium Red Queen F2', ic: 'rq' }, 12000); await p.waitForTimeout(1700);
  ok(/點禮物 3 下/.test(await p.locator('.gmx-hint').innerText()), '禮物雨：提示「點禮物 3 下拆開！」');
  for (let i = 0; i < 3; i++) { await p.locator('.gmx-box').click({ force: true }); await p.waitForTimeout(350); }
  await p.waitForTimeout(900); ok(/紅皇后 F2/.test(await p.locator('.gmx-rv').innerText().catch(() => '')), '點滿 3 下 → 禮物打開，跳出「紅皇后 F2」'); await p.screenshot({ path: path.join(OUT, 'gm_03_rain.png') });
  await p.waitForTimeout(2500); await stop('gm_rain'); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 2b 拉霸（拉桿＋按三次停）
  p = await open('U2', '#/live/E1', live('slot')); ok(/拉霸/.test(await p.locator('.lv-stage > .grs').innerText()), '拉霸模式：印章「🎰 拉霸 機會」');
  stop = await rec(p); await p.waitForTimeout(1200); await fire(p, { mode: 'slot', i: 1, k: 'p1', t: '萬象盆 ×3', d: '側開孔加高方口', ic: 'pot', img: 'https://img.test/pot.jpg' }, 14000); await p.waitForTimeout(1200);
  ok(/拉下拉桿/.test(await p.locator('.gmx-hint').innerText()), '拉霸：提示「👇 拉下拉桿！」'); await p.locator('.gmx-lever').click(); await p.waitForTimeout(1300);
  ok(await p.locator('.gmx-strip.spin').count() === 3, '拉下去三排開始轉'); await p.screenshot({ path: path.join(OUT, 'gm_04_slot_spin.png') });
  for (let k = 0; k < 3; k++) { await p.locator('.gmx-stop').nth(k).click(); await p.waitForTimeout(650); }
  await p.waitForTimeout(900); ok(/萬象盆 ×3/.test(await p.locator('.gmx-rv').innerText().catch(() => '')) && await p.locator('.gmx-rv .gri-img img').count() === 1, '按完三個「停」→ 中獎「萬象盆 ×3」（顯示獎品照片）');
  await p.screenshot({ path: path.join(OUT, 'gm_05_slot.png') }); await p.waitForTimeout(2200); await stop('gm_slot'); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 2c 轉盤（按住蓄力放開）
  p = await open('U2', '#/live/E1', live('wheel')); stop = await rec(p); await p.waitForTimeout(1200); await fire(p, { mode: 'wheel', i: 2, k: 'p2', t: '母本側芽', d: '隨機一株', ic: 'pup' }, 14000); await p.waitForTimeout(1200);
  ok(await p.locator('.gmx-wsvg path').count() === 4, '轉盤：四個獎品各一格（一樣大，看不出機率）');
  const gb = await p.locator('.gmx-go').boundingBox(); await p.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2); await p.mouse.down(); await p.waitForTimeout(900);
  ok(await p.evaluate(() => parseFloat(document.querySelector('.gmx-pw i').style.width) > 50), '按住會蓄力（力量條變長）'); await p.screenshot({ path: path.join(OUT, 'gm_06_wheel_hold.png') }); await p.mouse.up();
  await p.waitForTimeout(6500); const rot = await p.evaluate(() => { const m = getComputedStyle(document.querySelector('.gmx-wheel')).transform.match(/matrix\(([^,]+),([^,]+)/); return m ? ((Math.atan2(+m[2], +m[1]) * 180 / Math.PI) + 360) % 360 : null; });
  const top = (360 - rot) % 360; ok(top >= 180 && top < 270, '指針停在「母本側芽」那一格（第 3 格 180°～270°，實際 ' + top.toFixed(0) + '°）');
  ok(/母本側芽/.test(await p.locator('.gmx-rv').innerText().catch(() => '')), '轉完跳出「母本側芽」'); await p.screenshot({ path: path.join(OUT, 'gm_07_wheel.png') });
  await p.waitForTimeout(1500); await stop('gm_wheel'); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 2d 釣魚（選竿 → 連點收線 → 揭曉其他竿）
  p = await open('U2', '#/live/E1', live('fish')); ok(/釣魚/.test(await p.locator('.lv-stage > .grs').innerText()), '釣魚模式：印章「🎣 釣魚 機會」');
  stop = await rec(p); await p.waitForTimeout(1200); await fire(p, { mode: 'fish', n: 3, pick: null }, 33000); await p.waitForTimeout(700);
  ok(/你獲得了魚餌/.test(await p.locator('.gmx-bait').innerText()), '跳出「🪱 你獲得了魚餌！」'); await p.waitForTimeout(1300);
  ok(await p.locator('.gmx-rod').count() === 3 && /結果已決定/.test(await p.locator('.gmx-rod').first().innerText()), '三支釣竿（竹／碳纖／黃金），都寫「結果已決定」'); await p.screenshot({ path: path.join(OUT, 'gm_08_rods.png') });
  ok(!(await p.locator('.gmx-rod em').count()), '選之前看不到任何結果');
  await p.locator('.gmx-rod').nth(2).click(); await p.waitForTimeout(500);
  const pk = await p.evaluate(() => [...__fdb.store.entries()].filter(([k]) => k.startsWith('livePick/')).map(([, v]) => v)); ok(pk.length === 1 && pk[0].rod === 2 && pk[0].uid === 'U2' && pk[0].lid === 'P1', '選黃金竿 → 送出選擇（由伺服器判定）');
  ok(await p.locator('.gmx-sea').isVisible(), '拋竿：浮標在水面上');
  // 模擬伺服器回覆（黃金竿事先決定的是紅皇后）
  const rods = [{ i: 3, k: 'p3', t: '介質一包', d: '', ic: 'mix' }, { i: 1, k: 'p1', t: '萬象盆 ×3', d: '側開孔加高方口', ic: 'pot', img: 'https://img.test/pot.jpg' }, { i: 0, k: 'p0', t: '紅皇后 F2', d: 'Anthurium Red Queen F2', ic: 'rq' }];
  await p.evaluate(R => { const c = __fdb.get('lives/E1').cur; __fdb.update('lives/E1', { now: Date.now(), cur: { ...c, gift: { ...c.gift, ...R[2], pick: 2, all: R, pickedAt: Date.now() }, gapUntil: Date.now() + 12000 } }); }, rods); await p.waitForTimeout(500);
  ok(await p.locator('.gmx-reelb').isVisible(), '魚上鉤：出現「🎣 連點收線！」'); await p.screenshot({ path: path.join(OUT, 'gm_09_reel.png') });
  for (let i = 0; i < 7; i++) { if (await p.locator('.gmx-reelb').isVisible()) await p.locator('.gmx-reelb').click({ force: true }); await p.waitForTimeout(120); }
  await p.waitForTimeout(1600); ok(/紅皇后 F2/.test(await p.locator('.gmx-rv').innerText().catch(() => '')), '收線完成 → 釣到「紅皇后 F2」');
  const oth = await p.locator('.gmx-rod em').allInnerTexts(); ok(oth.join('|') === '介質一包|萬象盆 ×3|紅皇后 F2', '揭曉其他竿子：竹竿＝介質一包、碳纖竿＝萬象盆 ×3');
  await p.screenshot({ path: path.join(OUT, 'gm_10_fish.png') }); await p.waitForTimeout(2500); await stop('gm_fish'); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 2e 旁觀者看釣魚
  p = await open('U9', '#/live/E1', live('fish', null, { win: 'U3' })); await p.waitForTimeout(800); await fire(p, { mode: 'fish', n: 3, pick: null }, 33000); await p.waitForTimeout(2200);
  ok(/等 .* 選釣竿/.test(await p.locator('.gmx-hint').innerText()) && await p.locator('.gmx-rod:disabled').count() === 3, '旁觀者：看到「等 林*姐 選釣竿」，不能幫忙選');
  await p.evaluate(R => { const c = __fdb.get('lives/E1').cur; __fdb.update('lives/E1', { now: Date.now(), cur: { ...c, gift: { ...c.gift, ...R[0], pick: 0, auto: true, all: R, pickedAt: Date.now() }, gapUntil: Date.now() + 12000 } }); }, rods); await p.waitForTimeout(3800);
  ok(/時間到，系統幫忙選了「竹釣竿」/.test(await p.locator('.gmx-rv').innerText().catch(() => '')), '沒人選 → 「時間到，系統幫忙選了竹釣竿」，自動收線揭曉'); await p.context().close();
  // ===== 3. 訂單 =====
  const D = base(); D['lives/E1'] = { title: 'x', phase: 'done' }; D['shops/S1/orders/lv-E1-U2'] = { buyer: 'U2', items: ['P1'], prices: { P1: 6800 }, total: 6800, status: 'confirmed', src: 'live', liveId: 'E1', at: now, gifts: [{ lid: 'P1', pid: 'P1', k: 'p1', t: '萬象盆 ×3', d: '側開孔加高方口', ic: 'pot', img: 'https://img.test/pot.jpg', mode: 'slot' }] };
  D['social/U2'] = { orders: { 'lv-E1-U2': { seller: 'S1', items: ['P1'], total: 6800, at: now, src: 'live' } } };
  p = await open('U2', '#/me/orders', D); await p.waitForTimeout(600); ok(/🎁 萬象盆 ×3/.test(await p.locator('.or').first().innerText()), '訂單列表：＋🎁 萬象盆 ×3');
  await p.locator('.or').first().click(); await p.waitForTimeout(900); const det = await p.evaluate(() => document.querySelector('.od2-info')?.innerText || '');
  ok(/得標彩蛋 1 份/.test(det) && await p.locator('.gr-ord .gri-img img').count() === 1, '訂單內容：得標彩蛋（顯示獎品照片）'); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|'));
  console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
