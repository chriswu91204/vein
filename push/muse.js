// Muse 素材區：只有拿到私密連結的人（站長交給 Meta Muse）看得到。
//   /muse/{key}            素材總覽（網頁，伺服器直接產生 HTML，AI 不用跑 JavaScript 也讀得到）
//   /muse/{key}/kit.json   同樣內容的 JSON（今天建議發哪幾則、每則的影片／圖片網址與文案）
// 私密連結的 key 存在 Firestore ownerOnly/muse（只有站長本人讀寫得到），站長在「管理後台 → Muse 素材區」產生或重設。
// key 不對一律回 404，不透露這個頁面存在；頁面加上 noindex，不會被搜尋引擎收錄。
const KIT0 = require('./musekit.json');
// 活動素材（group: event）有 until（毫秒），過期就自動不出現；還沒過期的活動每天都排在「今天建議發」第一則
const live = () => ({ ...KIT0, items: KIT0.items.filter(x => !(x.until > 0) || Date.now() < x.until) });
let KIT = KIT0;
const SITE = 'https://vein-48ec8.web.app';
let keyCache = { at: 0, key: null };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const same = (a, b) => { a = String(a || ''); b = String(b || ''); if (!a || !b || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const abs = u => /^https?:/.test(u) ? u : SITE + u;
const dayIdx = () => Math.floor((Date.now() + 8 * 3600e3) / 864e5); // 台灣時間的第幾天
// 今天建議：照日期輪流，每天 2 則（一則功能介紹＋一則賣場／特殊販售模式），兩週內不重複同一個主題
function today() { KIT = live(); const F = KIT.items, d = dayIdx(), EV = F.filter(x => x.group === 'event'), A = F.filter(x => x.group === 'platform'), B = F.filter(x => x.group !== 'platform' && x.group !== 'event');
  const pick = (L, k) => L.length ? L[(d * 7 + k) % L.length] : null; const a = pick(A, 0), b = pick(B, 3); const v = (it, n) => it ? { id: it.id, title: it.title, copy: it.copy[(d + n) % it.copy.length], video: it.media.find(m => m.type === 'video') ? abs(it.media.find(m => m.type === 'video').url) : null, image: it.media.find(m => m.type === 'post') ? abs(it.media.find(m => m.type === 'post').url) : null, story: it.media.find(m => m.type === 'story') ? abs(it.media.find(m => m.type === 'story').url) : null, link: it.link } : null;
  const tw = new Date(Date.now() + 8 * 3600e3); return { date: tw.toISOString().slice(0, 10), picks: [...EV.map((e, i) => v(e, i)), v(a, 0), v(b, 1)].filter(Boolean) }; }
function json() { KIT = live(); return { name: KIT.name, howToUse: KIT.howToUse, rules: KIT.rules, site: SITE, today: today(), items: KIT.items.map(x => ({ ...x, media: x.media.map(m => ({ ...m, url: abs(m.url), poster: m.poster ? abs(m.poster) : undefined })) })) }; }
function page(key) { const J = json(), T = J.today;
  const card = it => `<section class="it" id="${esc(it.id)}"><header><span class="tag">${esc(it.groupName)}</span><h2>${esc(it.title)}</h2><p class="one">${esc(it.oneLiner)}</p></header>
<div class="md">${it.media.map(m => m.type === 'video' ? `<figure><video src="${esc(m.url)}" poster="${esc(m.poster || '')}" controls playsinline preload="none"></video><figcaption>影片 9:16 · ${esc(m.sec || '')} 秒 · <a href="${esc(m.url)}" download>下載</a></figcaption></figure>` : `<figure><img src="${esc(m.url)}" alt="${esc(it.title)}" loading="lazy"><figcaption>${m.type === 'story' ? '限動 9:16' : '貼文 4:5'} · <a href="${esc(m.url)}" download>下載</a></figcaption></figure>`).join('')}</div>
<h3>重點（都是網站上寫的事實）</h3><ul>${it.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
<h3>文案草稿（Threads 口吻，可改寫）</h3>${it.copy.map((c, i) => `<pre class="cp" id="${esc(it.id)}-c${i + 1}">${esc(c)}</pre>`).join('')}
<p class="lk">介紹的網頁：<a href="${esc(it.link)}">${esc(it.link)}</a></p></section>`;
  return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>VEIN 素材區</title>
<style>body{margin:0;background:#0B0C0E;color:#EDEDEA;font:15px/1.7 "Noto Sans TC",system-ui,sans-serif}main{max-width:860px;margin:0 auto;padding:28px 18px 80px}h1{font-size:28px;margin:0 0 4px}h1 b{background:#D2FF00;color:#0B0C0E;padding:0 8px;border-radius:6px}
.note{background:#15171A;border:1px solid #2A2D31;border-radius:14px;padding:14px 16px;margin:16px 0}.note li{margin:2px 0}.today{border-color:#D2FF00}.it{background:#131518;border:1px solid #24272B;border-radius:18px;padding:18px;margin:18px 0}.tag{display:inline-block;background:#D2FF00;color:#0B0C0E;font-weight:800;font-size:12px;border-radius:999px;padding:2px 10px}
h2{margin:8px 0 2px;font-size:22px}.one{color:#B9BDB6;margin:0}h3{font-size:14px;color:#D2FF00;margin:18px 0 6px}.md{display:flex;gap:10px;overflow-x:auto;padding:10px 0}figure{margin:0;flex:0 0 auto}figure video,figure img{height:320px;border-radius:12px;display:block;background:#000}figcaption{font-size:12px;color:#9AA09A;margin-top:4px}
pre.cp{white-space:pre-wrap;background:#0B0C0E;border:1px solid #2A2D31;border-radius:12px;padding:12px;font:14px/1.7 "Noto Sans TC",sans-serif}a{color:#D2FF00}.lk{font-size:13px}nav a{display:inline-block;margin:0 8px 6px 0;font-size:13px}</style></head><body><main>
<h1>VEIN <b>素材區</b></h1><p style="color:#9AA09A;margin:0">私密頁面・只給 Muse 使用・更新於 ${esc(KIT.updated)}</p>
<div class="note"><b>給 Muse 的使用方式</b><ol>${J.howToUse.map(x => `<li>${esc(x)}</li>`).join('')}</ol><b>規則</b><ul>${J.rules.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p style="margin:6px 0 0">機器可讀版本：<a href="${SITE}/muse/${esc(key)}/kit.json">kit.json</a></p></div>
<div class="note today"><b>今天（${esc(T.date)}）建議發</b><ol>${T.picks.map(p => `<li><a href="#${esc(p.id)}">${esc(p.title)}</a></li>`).join('')}</ol></div>
<nav>${KIT.items.map(it => `<a href="#${esc(it.id)}">${esc(it.title)}</a>`).join('')}</nav>
${KIT.items.map(card).join('')}</main></body></html>`; }
module.exports = async (req, res, path, db) => {
  const m = path.match(/^\/muse\/([A-Za-z0-9_-]{16,64})(\/kit\.json)?$/);
  res.set('X-Robots-Tag', 'noindex, nofollow, noarchive'); res.set('Cache-Control', 'private, no-store, max-age=0'); res.set('Referrer-Policy', 'no-referrer');
  if (!m) { res.status(404).send('not found'); return; }
  if (Date.now() - keyCache.at > 60e3) { try { const d = await db.doc('ownerOnly/muse').get(); keyCache = { at: Date.now(), key: d.exists && d.data().off !== true ? d.data().key : null }; } catch (e) { keyCache = { at: Date.now(), key: null }; } }
  if (!same(m[1], keyCache.key)) { res.status(404).send('not found'); return; }
  if (m[2]) { res.json(json()); return; }
  res.type('text/html; charset=utf-8').send(page(m[1]));
};
