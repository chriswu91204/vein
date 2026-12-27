// Muse 素材區：在 GitHub Actions 裡用真的瀏覽器拍「公開頁面」（沒登入的訪客看到的畫面）。
// 不讀資料庫、不用任何金鑰，輸出只有公開頁面的截圖與錄影。
//   node kitcap.js            → 依 IMG_PATHS 指定的設定檔（tools/diag/kit/*.json）拍攝
// 設定檔格式：{ shots:[{name,hash,full?,wait?}], clips:[{name,hash,steps:[...]}] }
//   steps：{scroll:px, frames:n} 平滑捲動；{wait:ms, frames:n} 停住錄 n 格；{click:"選擇器"}；{tap:[x,y]}
const { execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const SITE = 'https://vein-48ec8.web.app/';
const cfgName = (process.env.IMG_PATHS || 'survey').replace(/[^a-z0-9_-]/gi, '');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'kit', cfgName + '.json'), 'utf8'));
execSync('npm i playwright@1.49.1 ffmpeg-static@5 --no-audit --no-fund', { stdio: 'inherit' });
const FF = require('ffmpeg-static');
execSync('npx playwright install --with-deps chromium', { stdio: 'inherit' });
const { chromium } = require('playwright');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-TW', timezoneId: 'Asia/Taipei' });
  // 新訪客會看到的 Cookie／教學提示先關掉，畫面才乾淨
  await ctx.addInitScript(() => { try { localStorage.setItem('vein.ck', '1'); localStorage.setItem('vein.coach', '1'); } catch (e) {} });
  const log = [];
  const open = async (p, hash, extra) => { await p.goto(SITE + (hash || ''), { waitUntil: 'domcontentloaded', timeout: 60000 }); await sleep((cfg.settle || 6000) + (extra || 0)); await p.evaluate(() => document.querySelectorAll('.gt-ov,.coach,.ckbar,#ckbar').forEach(x => x.remove())).catch(() => {}); };
  for (const s of cfg.shots || []) {
    const p = await ctx.newPage();
    try { await open(p, s.hash, s.wait || 0);
      await p.screenshot({ path: path.join(OUT, 'shot_' + s.name + '.jpg'), type: 'jpeg', quality: 86, fullPage: !!s.full });
      const h = await p.evaluate(() => document.documentElement.scrollHeight); log.push({ shot: s.name, ok: true, h });
    } catch (e) { log.push({ shot: s.name, ok: false, err: String(e.message).slice(0, 200) }); }
    await p.close();
  }
  for (const c of cfg.clips || []) {
    const p = await ctx.newPage(); const dir = path.join(OUT, 'f_' + c.name); fs.mkdirSync(dir, { recursive: true }); let f = 0;
    const snap = async () => { await p.screenshot({ path: path.join(dir, String(f++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90 }); };
    try { await open(p, c.hash, c.wait || 0);
      for (const st of c.steps) {
        if (st.scroll) { const n = st.frames || 30; for (let i = 0; i < n; i++) { const k = (1 - Math.cos(Math.PI * (i + 1) / n)) / 2 - (1 - Math.cos(Math.PI * i / n)) / 2; await p.evaluate(dy => window.scrollBy(0, dy), st.scroll * k); await sleep(30); await snap(); } }
        else if (st.wait) { const n = st.frames || Math.round(st.wait / 33); for (let i = 0; i < n; i++) { await sleep(st.wait / n); await snap(); } }
        else if (st.click) { await p.locator(st.click).first().click({ timeout: 5000 }).catch(e => log.push({ clip: c.name, miss: st.click })); }
        else if (st.tap) { await p.mouse.click(st.tap[0], st.tap[1]); }
        else if (st.type) { const L = p.locator(st.type.sel).first(); await L.click({ timeout: 5000 }).catch(() => {}); await L.fill('').catch(() => {}); for (const ch of st.type.text) { await L.press(ch === '-' ? 'Minus' : ch).catch(() => L.type(ch)); for (let i = 0; i < (st.type.fpc || 2); i++) { await sleep(20); await snap(); } } }
        else if (st.hash) { await p.evaluate(h => { location.hash = h; }, st.hash); }
      }
      execSync(`${FF} -loglevel error -y -framerate 30 -i ${dir}/%04d.jpg -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p ${path.join(OUT, 'clip_' + c.name + '.mp4')}`);
      fs.rmSync(dir, { recursive: true, force: true }); log.push({ clip: c.name, ok: true, frames: f });
    } catch (e) { log.push({ clip: c.name, ok: false, err: String(e.message).slice(0, 200) }); fs.rmSync(dir, { recursive: true, force: true }); }
    await p.close();
  }
  fs.writeFileSync(path.join(OUT, 'kitcap.json'), JSON.stringify(log, null, 1));
  console.log(JSON.stringify(log));
  await b.close();
})();
