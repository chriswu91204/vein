// 管理後台 → Muse 素材區：「複製 Prompt」會把私密連結放進給 Muse 的 Prompt
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const FAKE = fs.readFileSync(path.join(__dirname, 'fakefb.js'), 'utf8'); const KEY = 'TESTKEY_abcdefghijklmnopqrstuv';
const docs = { 'ownerOnly/muse': { key: KEY, at: 1, off: false } };
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript(d => { window.__SEED = d; try { localStorage.setItem('vein.ck', '1'); } catch (e) {} new MutationObserver(() => document.querySelectorAll('.gt-ov,.coach').forEach(x => x.remove())).observe(document, { childList: true, subtree: true }); }, { me: 'U1', admin: true, names: { U1: '站長' }, docs });
  await ctx.route('**/*', r => { const u = r.request().url(); if (u.includes('/js/vein-firebase.js')) return r.fulfill({ contentType: 'text/javascript', body: FAKE }); if (u.startsWith('http://localhost:8767')) return r.continue(); return r.abort(); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8767/#admin/muse'); await p.waitForTimeout(4000);
  const ta = p.locator('.mp-ta'); ok(await ta.count() === 1, '有「給 Muse 的 Prompt」');
  const v = await ta.inputValue(); ok(v.includes('/muse/' + KEY), 'Prompt 裡已經放好私密連結'); ok(/今天建議發/.test(v) && /#觀葉植物/.test(v) && /必中/.test(v), 'Prompt 包含發文方式與禁用字');
  await p.locator('.mp-cp').click(); await p.waitForTimeout(400); const clip = await p.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  ok(clip === v, '按「複製 Prompt」複製整段');
  await p.locator('.mp-box').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(__dirname, 'out/muse_prompt.png') });
  ok(!errs.length, '沒有錯誤 ' + errs.join(' | ')); await b.close(); console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0); })();
