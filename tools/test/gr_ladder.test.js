// 闖關型彩蛋（伺服器）：每關過關機率照設定、前進／收手／爆掉、飛機爆炸時間、時間到自動結算、彈珠台可以沒中
const fs = require('fs'), path = require('path'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const src = fs.readFileSync(path.join(__dirname, '../../push/index.js'), 'utf8');
const blk = src.slice(src.indexOf('const GR_PRIZES'), src.indexOf('exports._gr'));
const G = new Function('require', blk + '; return { grRoll, grCfg, grMove, grAuto, GR_CRASH_STEP };')(require);
const PR = [{ t: '介質', ic: 'mix' }, { t: '盆器', ic: 'pot' }, { t: '紅皇后', ic: 'rq' }];
const pct = (a, b) => (a / b * 100).toFixed(1) + '%';
// 共用獎池：介質 60、盆器 25、紅皇后 5、銘謝惠顧 10 → 關卡順序 介質→盆器→紅皇后；能到第 1／2／3 關＝90%／30%／5%
for (const mode of ['cross', 'mines', 'pump', 'crash']) {
  const ev = { gr: { on: true, games: [mode], prizes: [{ t: '紅皇后', ic: 'rq' }, { t: '介質', ic: 'mix' }, { t: '盆器', ic: 'pot' }] } }, pv = { p: 1000, w: [5, 60, 25], nil: 10 }; const N = 60000, cnt = [0, 0, 0, 0];
  let lvl = null; for (let i = 0; i < N; i++) { const r = G.grRoll(ev, pv); cnt[r.sec.L]++; lvl = r.pub.lvl; }
  const ge = k => cnt.slice(k).reduce((a, b) => a + b, 0) / N;
  if (mode === 'cross') ok(JSON.stringify(lvl) === '[1,2,0]', '關卡順序自動排：越常見越前面（介質 → 盆器 → 紅皇后）');
  if (mode === 'mines') { ok(ge(1) === 1 && Math.abs(ge(2) - 30 / 90) < .01 && Math.abs(ge(3) - 5 / 90) < .005, 'mines：沒有銘謝惠顧 → 第 1 關一定過；一路衝到底 介質／盆器／紅皇后 = ' + [[1, 2], [2, 3], [3, 4]].map(([a, b]) => ((ge(a) - (b < 4 ? ge(b) : 0)) * 100).toFixed(1) + '%').join('／') + '（60／25／5 重新分配）'); continue; }
  ok(Math.abs(ge(1) - .9) < .008 && Math.abs(ge(2) - .3) < .01 && Math.abs(ge(3) - .05) < .005, mode + '：一路衝到底拿到 介質／盆器／紅皇后 的機率 ' + [[1, 2], [2, 3], [3, 4]].map(([a, b]) => ((ge(a) - (b < 4 ? ge(b) : 0)) * 100).toFixed(1) + '%').join('／') + '，沒中 ' + ((1 - ge(1)) * 100).toFixed(1) + '%（設定 60／25／5／10）');
}
const r0 = G.grRoll({ gr: { mode: 'cross', prizes: PR } }, { p: 1000, w: [5, 3, 1] }); ok(r0.pub.st === 'play' && r0.pub.lv === 0 && r0.pub.n === 3 && !('L' in r0.pub) && r0.sec.L != null, '畫面只知道「第幾關、共幾關」，看不到最多能過幾關');
// 前進／收手／爆
const cur = g => ({ lid: 'L1', top: { uid: 'U2' }, gift: g }); const P = G.grCfg({ gr: { mode: 'cross', prizes: PR } }, { w: [3, 2, 1] }).lv;
let g = { mode: 'cross', st: 'play', lv: 0, n: 3 }, sec = { L: 2 }, now = Date.now();
let r = G.grMove(cur(g), g, sec, P, 'go', 'U9', now); ok(r.res === 'notyou', '別人不能幫忙按');
r = G.grMove(cur(g), g, sec, P, 'stop', 'U2', now); ok(r.res === 'none' && r.cur.gift.st === 'none' && !r.lot, '一關都沒過就收手：沒有獎品');
r = G.grMove(cur(g), g, sec, P, 'go', 'U2', now); ok(r.res === 'ok' && r.cur.gift.lv === 1, '前進 → 第 1 關'); g = r.cur.gift;
r = G.grMove(cur(g), g, sec, P, 'go', 'U2', now); ok(r.res === 'ok' && r.cur.gift.lv === 2, '前進 → 第 2 關'); g = r.cur.gift;
const stopNow = G.grMove(cur(g), g, sec, P, 'stop', 'U2', now); ok(stopNow.res === 'win' && stopNow.cur.gift.t === '盆器' && stopNow.lot.t === '盆器' && stopNow.cur.gift.st === 'win', '在第 2 關收手 → 拿第 2 關獎品「盆器」（記進拍品／訂單）');
r = G.grMove(cur(g), g, sec, P, 'go', 'U2', now); ok(r.res === 'bust' && r.cur.gift.st === 'bust' && !r.lot && r.cur.gift.bustLv === 3 && r.cur.gift.L === 2, '貪心再前進 → 爆掉，什麼都沒有（結束後才公開最多能到第 2 關）');
ok(r.cur.gapUntil - now >= 6000 && r.cur.gapUntil - now < 8000, '結束後只再停 6.5 秒，不會拖到原本的時限');
g = { mode: 'pump', st: 'play', lv: 2, n: 3 }; r = G.grMove(cur(g), g, { L: 3 }, P, 'go', 'U2', now); ok(r.res === 'win' && r.cur.gift.lv === 3 && r.cur.gift.t === '紅皇后', '過完最後一關 → 自動拿最大獎');
g = { mode: 'mines', st: 'bust', lv: 1, n: 3 }; r = G.grMove(cur(g), g, { L: 1 }, P, 'go', 'U2', now); ok(r.res === 'over', '已經結束：不能再按');
// 時間到自動結算
g = { mode: 'mines', st: 'play', lv: 1, n: 3 }; r = G.grAuto(cur(g), g, { L: 3 }, P, now); ok(r.cur.gift.st === 'win' && r.cur.gift.t === '介質', '時間到還沒收手：自動用目前的關卡領獎');
g = { mode: 'mines', st: 'play', lv: 0, n: 3 }; r = G.grAuto(cur(g), g, { L: 3 }, P, now); ok(r.cur.gift.st === 'win' && r.cur.gift.lv === 1 && r.lot && r.lot.t === P[0].t, '時間到一關都沒動：系統幫忙走第 1 關，領第 1 關的獎品（不是最高）');
g = { mode: 'mines', st: 'play', lv: 2, n: 3 }; r = G.grAuto(cur(g), g, { L: 3 }, P, now); ok(r.cur.gift.st === 'win' && r.cur.gift.lv === 2 && r.lot.t === P[1].t, '時間到停在第 2 關：領第 2 關（目前這關）的獎品，不是最高');
g = { mode: 'cross', st: 'play', lv: 0, n: 3 }; r = G.grAuto(cur(g), g, { L: 0 }, P, now); ok(r.cur.gift.st === 'none', '時間到、第 1 關就會爆的情況：沒有獎品');
// 飛機
const st = G.GR_CRASH_STEP, t0 = now; g = { mode: 'crash', st: 'play', lv: 0, n: 3, t0, step: st, by: t0 + 3 * st + 1500 };
sec = { L: 1, crashT: t0 + st + 1000 };
r = G.grMove(cur(g), g, sec, P, 'stop', 'U2', t0 + 500); ok(r.res === 'early', '飛機還沒到第 1 關就跳傘：不行（按鈕也是灰的）');
r = G.grMove(cur(g), g, sec, P, 'stop', 'U2', t0 + st + 300); ok(r.res === 'win' && r.cur.gift.t === '介質', '過了第 1 關、爆炸前跳傘 → 拿「介質」');
r = G.grMove(cur(g), g, sec, P, 'stop', 'U2', t0 + st + 1200); ok(r.res === 'bust' && r.cur.gift.st === 'bust', '爆炸後才按跳傘：沒有獎品');
r = G.grMove(cur(g), g, sec, P, 'poll', 'U9', t0 + st + 500); ok(r.res === 'fly' && !r.cur, '還沒爆：大家看到的是繼續飛');
r = G.grMove(cur(g), g, sec, P, 'poll', 'U9', t0 + st + 1100); ok(r.res === 'bust', '時間過了爆炸點：任何人來問都會公布爆炸');
r = G.grMove(cur(g), g, sec, P, 'stop', 'U9', t0 + st + 300); ok(r.res === 'notyou', '別人不能幫忙跳傘');
r = G.grAuto(cur(g), g, { L: 3, crashT: null }, P, g.by + 10); ok(r.cur.gift.st === 'win' && r.cur.gift.lv === 3, '一路沒爆、沒人按：飛到頂自動拿最大獎');
let early = 0, late = 0; for (let i = 0; i < 20000; i++) { const x = G.grRoll({ gr: { mode: 'crash', prizes: PR } }, { p: 1000, w: [3, 2, 1], nil: 3 }); if (x.sec.crashT) { const k = (x.sec.crashT - x.pub.t0) / st; if (Math.floor(k) !== x.sec.L) late++; if (k - Math.floor(k) < .05) early++; } }
ok(late === 0, '爆炸時間一定落在「最多能到的關」和下一關之間');
// 彈珠台：可以沒中
for (const m of ['rain', 'fish', 'slot', 'wheel', 'plinko', 'mines']) { let n2 = 0; for (let i = 0; i < 4000; i++) { const x = G.grRoll({ gr: { games: [m], prizes: PR } }, { p: 1000, w: [1, 1, 1], nil: 9 }); if (x.pub.nil || (x.sec && x.sec.L === 0) || (x.sec && x.sec.rods && x.sec.rods.some(r => r.nil))) n2++; } ok(n2 === 0, m + '：不會有銘謝惠顧（只有開飛機／過馬路／吹氣球會有）'); }
for (const m of ['crash', 'cross', 'pump']) { let n3 = 0; for (let i = 0; i < 20000; i++) if (G.grRoll({ gr: { games: [m], prizes: PR } }, { p: 1000, w: [1, 1, 1], nil: 1 }).sec.L === 0) n3++; ok(Math.abs(n3 / 20000 - .25) < .015, m + '：銘謝惠顧照比重 ' + pct(n3, 20000) + '（設定 25%）'); }
// 遊戲比重：觸發後玩哪一種
const ge2 = { gr: { games: ['rain', 'fish', 'cross', 'crash', 'plinko'], prizes: PR } }, gc = {}; for (let i = 0; i < 50000; i++) { const x = G.grRoll(ge2, { p: 1000, w: [1, 1, 1], gw: { rain: 10, fish: 20, cross: 30, crash: 30, plinko: 10 } }); gc[x.pub.mode] = (gc[x.pub.mode] || 0) + 1; }
ok(['rain', 'fish', 'cross', 'crash', 'plinko'].every((m, i) => Math.abs(gc[m] / 50000 - [.1, .2, .3, .3, .1][i]) < .01), '遊戲比重 10／20／30／30／10 → ' + ['rain', 'fish', 'cross', 'crash', 'plinko'].map(m => pct(gc[m], 50000)).join('／'));
let tr = 0; for (let i = 0; i < 50000; i++) if (G.grRoll(ge2, { p: 100, w: [1, 1, 1], gw: { rain: 1, fish: 1, cross: 1, crash: 1, plinko: 1 } })) tr++; ok(Math.abs(tr / 50000 - .1) < .005, '觸發機率 10%（五種遊戲共用）→ ' + pct(tr, 50000));
const gz = {}; for (let i = 0; i < 3000; i++) { const x = G.grRoll(ge2, { p: 1000, w: [1, 1, 1], gw: { rain: 0, fish: 0, cross: 5, crash: 0, plinko: 0 } }); gz[x.pub.mode] = 1; } ok(Object.keys(gz).join() === 'cross', '遊戲比重設 0 的不會出現');
console.log('PASS', pass, 'FAIL', fail); process.exit(fail ? 1 : 0);
