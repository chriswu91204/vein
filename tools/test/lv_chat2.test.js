// 拍賣會聊天室：只顯示聊天文字（沒有出價、成交訊息）；有出價的人也能發言
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'out'); const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'profiles/U2': { name: '王小明', phoneVerified: true },
  'shops/S1/plants/A1': { code: 'AN-SWL-00501', species: 'Anthurium warocqueanum', kind: 'seedling', status: 'available', createdAt: iso(now), shop: 'S1' },
  'lives/E1': { title: '測試', phase: 'on', dur: 60, startAt: now - 6e4, now, cur: { lid: 'A1', pid: 'A1', shop: 'S1', i: 0, start: 500, top: { uid: 'U2', amt: 900, at: now - 2000 }, n: 2, bu: { U2: 1 }, startedAt: now - 5e4, previewUntil: now - 4e4, endsAt: now + 6e4, code: 'AN-SWL-00501' } },
  'lives/E1/lots/A1': { pid: 'A1', shop: 'S1', code: 'AN-SWL-00501', start: 500, ord: 1, status: 'live', at: now - 1e6 },
  'lives/E1/lots/A1/bids/b1': { uid: 'U3', amt: 700, at: now - 9000 }, 'lives/E1/lots/A1/bids/b2': { uid: 'U2', amt: 900, at: now - 2000 },
  'lives/E1/chat/c1': { uid: 'U3', n: '林小姐', t: '這顆好漂亮', at: now - 5000 } };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); localStorage.setItem('vein.lvrule', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: 'U2', names: { S1: 'SlowLeaf', U2: '王小明', U3: '林小姐' }, docs });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8767/#/live/E1'); await p.waitForTimeout(4000);
  const ov = await p.locator('.lv-chat').innerText().catch(() => ''); ok(/好漂亮/.test(ov) && !/出價|開拍|NT\$/.test(ov), '畫面上的聊天：只有聊天文字 → ' + ov.replace(/\n/g, ' / '));
  await p.click('.lv-cbtn'); await p.waitForTimeout(800);
  const t = await p.locator('.lv-cs .lvc-list').innerText(); ok(/好漂亮/.test(t) && !/出價|開拍|成交|NT\$/.test(t), '聊天室：沒有出價、開拍、成交訊息 → ' + t.replace(/\n/g, ' / '));
  const inp = p.locator('.lv-cs .lvc-in'); ok(!/競標/.test(await inp.getAttribute('placeholder')) && !(await p.locator('.lv-cs.mute').count()), '有出價的人（U2 領先中）不會被鎖：' + await inp.getAttribute('placeholder'));
  const rb = await p.locator('.lv-cs .lvc-rule').isVisible().catch(() => false); if (rb) await p.locator('.lv-cs .lvc-rule button').first().click().catch(() => {});
  await inp.fill('我也想要'); await inp.press('Enter'); await p.waitForTimeout(800);
  ok(/我也想要/.test(await p.locator('.lv-cs .lvc-list').innerText()), '送出成功顯示在聊天室');
  await p.screenshot({ path: path.join(OUT, 'lv_chat2.png') });
  ok(!errs.length, '沒有 JS 錯誤 ' + errs.join('|')); console.log('PASS', pass, 'FAIL', fail); await b.close(); process.exit(fail ? 1 : 0); })();
