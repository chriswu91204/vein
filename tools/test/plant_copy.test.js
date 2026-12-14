// 植物管理：一鍵複製（同品種、同父母本）、複製多株、父母本選擇（縮圖、最近用過、交換）
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true }); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const { docs } = require('./seed_reg.js');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
(async () => { const b = await chromium.launch();
  const open = async hash => { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.regTipOff', 'true'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: 'S1', names: { S1: 'SlowLeaf' }, docs });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
    const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.goto('http://localhost:8767/' + hash); await p.waitForTimeout(3500); return p; };
  const plants = p => p.evaluate(() => [...__fdb.store.entries()].filter(([k]) => /^shops\/S1\/plants\/[^/]+$/.test(k)).map(([k, v]) => ({ id: k.split('/').pop(), ...v })));
  let p = await open('#admin/reg'); const W = t => p.waitForTimeout(t);
  ok(await p.locator('.tv-row .tv-q.tvcp').count() >= 3, '植物管理每列都有「⧉ 複製」');
  const h0 = await p.locator('.tv-row').first().evaluate(e => e.getBoundingClientRect().height); ok(h0 < 200, '列高正常（' + Math.round(h0) + 'px）');
  const n0 = (await plants(p)).length;
  // 1. 複製母株 Queen Dark
  await p.locator('.tv-row').first().locator('.tv-q.tvcp').click(); await W(1500);
  let L = await plants(p); const c1 = L.find(x => x.copyOf === 'M1');
  ok(L.length === n0 + 1 && c1, '按一下 → 多一株');
  ok(c1 && c1.species === 'Anthurium warocqueanum' && c1.cultivar === 'Queen Dark' && c1.kind === 'mother', '品種、名稱、類型一樣');
  ok(c1 && c1.code !== 'AN-SWL-00101' && /^AN-[A-Z0-9]+-\d{5}$/.test(c1.code), '新編號 ' + (c1 && c1.code));
  ok(c1 && c1.photoCount === 0 && c1.listed === false && c1.hidden === true, '沒照片、未上架、先不公開');
  ok(await p.locator('.pe-head').isVisible() && /照片就會公開/.test(await p.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join())), '直接打開新植株的編輯頁＋提示');
  await p.screenshot({ path: path.join(OUT, 'copy_01_edit.png') });
  // 2. 複製實生苗（同批次、同父母本）→ 從植株編輯頁的「複製一株」
  await p.evaluate(() => { location.hash = '#admin/reg/B3'; }); await W(900);
  await p.locator('.pe-acts2 button:has-text("複製一株")').click(); await W(1500);
  L = await plants(p); const c2 = L.find(x => x.copyOf === 'B3');
  ok(c2 && c2.momId === 'M3' && c2.dadId === 'M2' && c2.momCode === 'AN-SWL-00103' && c2.dadCode === 'AN-SWL-00102', '實生苗：母本、父本都帶過去');
  ok(c2 && c2.batch === 'bt1' && c2.cross === 'Red Queen 2.0 × Silver' && (c2.tags || []).includes('實生苗'), '同批次、同備註、同標籤');
  // 3. 外部親本（不在 VEIN）
  await p.evaluate(() => { location.hash = '#admin/reg/X1'; }); await W(900); await p.locator('.pe-acts2 button:has-text("複製一株")').click(); await W(1500);
  L = await plants(p); const c3 = L.find(x => x.copyOf === 'X1');
  ok(c3 && c3.momExt?.name === 'Papi RL' && c3.dadExt?.name === 'Dark Phoenix' && c3.momCode === 'Papi RL', '外部親本（名稱）也帶過去');
  // 4. 側芽 → 編號接在母株後面
  await p.evaluate(() => { location.hash = '#admin/reg/U2'; }); await W(900); await p.locator('.pe-acts2 button:has-text("複製一株")').click(); await W(1500);
  L = await plants(p); const c4 = L.find(x => x.copyOf === 'U2'); ok(c4 && c4.code === 'AN-SWL-00101-S04' && c4.momId === 'M1' && c4.kind === 'pup', '側芽：編號接母株 → ' + (c4 && c4.code));
  // 5. 複製多株
  await p.evaluate(() => { __vein.plantCopyAsk(__vein.S.plants.get('B1')); }); await W(400); await p.fill('dialog[open] input[type=number]', '4'); await p.click('dialog[open] button:has-text("複製")'); await W(2500);
  L = await plants(p); const c5 = L.filter(x => x.copyOf === 'B1'); ok(c5.length === 4 && new Set(c5.map(x => x.code)).size === 4 && c5.every(x => x.momId === 'M3' && x.batch === 'bt1'), '複製 4 株：4 個不同編號、同父母本');
  ok(c5.every(x => x.price === 1500), '價格先帶入（之後上架不用重打）');
  const codes = L.map(x => x.code); ok(new Set(codes).size === codes.length, '全部編號沒有重複（' + codes.length + ' 株）');
  // 6. 在植物管理看得到（同一批疊在一起）
  await p.evaluate(() => { location.hash = '#admin/reg'; }); await W(900); await p.screenshot({ path: path.join(OUT, 'copy_02_reg.png') });
  ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.context().close();
  // 7. 登錄一株：父母本縮圖、最近用過、交換
  p = await open('#admin/new');
  await p.evaluate(() => localStorage.setItem('vein.parRecent', JSON.stringify(['M2']))); await p.reload(); await p.waitForTimeout(3500);
  await p.locator('[data-t=seedling]').click(); await p.waitForTimeout(300);
  await p.locator('.nf .cb input[role=combobox]').nth(1).click(); await p.waitForTimeout(400);
  const first = await p.locator('.cb-list:not([hidden]) .cb-opt').first().innerText();
  ok(/AN-SWL-00102/.test(first) && /最近用過/.test(first), '最近用過的親本排第一：' + first.replace(/\n/g, ' '));
  ok(await p.locator('.cb-list:not([hidden]) .cb-opt img.cb-im').count() > 0, '搜尋結果有縮圖');
  await p.locator('.cb-list:not([hidden]) .cb-opt').first().click(); await p.waitForTimeout(300);
  await p.locator('.nf .cb input[role=combobox]').nth(2).click(); await p.waitForTimeout(300); await p.locator('.cb-list:not([hidden]) input.cb-q').fill('00101'); await p.waitForTimeout(300); await p.locator('.cb-list:not([hidden]) .cb-opt').first().click(); await p.waitForTimeout(300);
  const before = await p.evaluate(() => [...document.querySelectorAll('.nf .cb')].slice(1, 3).map(c => c.dataset.value));
  await p.click('.par-swap'); await p.waitForTimeout(400);
  const after = await p.evaluate(() => [...document.querySelectorAll('.nf .cb')].slice(1, 3).map(c => c.dataset.value));
  ok(before[0] === after[1] && before[1] === after[0] && before[0] !== before[1], '⇄ 交換母本／父本：' + before.join('×') + ' → ' + after.join('×'));
  ok(/種子親/.test(await p.locator('.nf').innerText()) && /花粉親/.test(await p.locator('.nf').innerText()), '標明母本＝種子親、父本＝花粉親');
  await p.evaluate(() => document.querySelector('.par-swap').scrollIntoView({ block: 'center' })); await p.screenshot({ path: path.join(OUT, 'copy_03_swap.png') });
  ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|'));
  console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
