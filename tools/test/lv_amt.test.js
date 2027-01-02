// 過往拍賣會不公開成交金額：一般人看不到、賣家／得標者／站長看得到
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const now = Date.now(), iso = t => new Date(t).toISOString();
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const IM = '_pv/03de058e-1923.jpeg';
const docs = { 'shops/S1': { name: 'SlowLeaf', owner: 'S1' }, 'site/sellers': { approved: { S1: { at: 1 } } },
  'shops/S1/plants/P1': { code: 'AN-SWL-00601', species: 'Anthurium', kind: 'seedling', status: 'sold', createdAt: iso(now), shop: 'S1', thumb: IM, coverThumb: IM, media: [{ type: 'image', url: IM }] },
  'shops/S1/plants/P2': { code: 'AN-SWL-00602', species: 'Anthurium', kind: 'seedling', status: 'sold', createdAt: iso(now), shop: 'S1', thumb: IM, coverThumb: IM, media: [{ type: 'image', url: IM }] },
  'lives/E1/lots/P1': { pid: 'P1', shop: 'S1', code: 'AN-SWL-00601', start: 1, ord: 1, status: 'sold', winner: 'U2', final: 6800, at: 1 },
  'lives/E1/lots/P2': { pid: 'P2', shop: 'S1', code: 'AN-SWL-00602', start: 1, ord: 2, status: 'sold', winner: 'U3', final: 4200, at: 2 },
  'lives/E1': { title: '跨年夜拍賣會', dur: 60, phase: 'done', startAt: now - 864e5, finalized: true, nSold: 2 } };
(async () => { const b = await chromium.launch();
  for (const [me, admin, tag, seeAll, seeMine] of [['U9', false, '一般會員', false, false], [null, false, '沒登入', false, false], ['U2', false, '得標者', false, true], ['S1', false, '賣家', true, true], ['AD', true, '站長', true, true]]) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.no3d', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me, admin, names: { S1: 'SlowLeaf', U2: '小明', U3: '阿美' }, docs });
    await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8767/#/live/E1'); await p.waitForTimeout(3500);
    const top = await p.locator('.lv-start').innerText().catch(() => ''); ok(/2 件成交/.test(top) && (admin ? /總成交/.test(top) : !/NT\$|總成交/.test(top)), tag + '：結束頁' + (admin ? '顯示總成交（只有站長）' : '只寫件數、沒有金額') + '｜' + top.replace(/\n/g, ' '));
    await p.locator('button', { hasText: '看全部拍品' }).first().click(); await p.waitForTimeout(800);
    const sts = await p.locator('.lv-lt-st').allInnerTexts(); const a = sts[0] || '', c = sts[1] || '';
    ok((seeMine ? /6,800/.test(a) : !/NT\$/.test(a)) && (seeAll ? /4,200/.test(c) : !/NT\$/.test(c)), tag + '：拍品清單 ' + JSON.stringify(sts));
    ok(!errs.length, tag + '：沒有錯誤 ' + errs.join(' | ')); await ctx.close(); }
  await b.close(); console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })();
