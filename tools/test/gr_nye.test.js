// 跨年夜場：100% 觸發、沒有銘謝惠顧、會爆的遊戲中獎機率 ×1.5、沒有開飛機
const fs = require('fs'), path = require('path'); let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log(c ? '✓' : '✗', m); };
const src = fs.readFileSync(path.join(__dirname, '../../push/index.js'), 'utf8');
const blk = src.slice(src.indexOf('const GR_PRIZES'), src.indexOf('exports._gr'));
const G = new Function('require', blk + '; return { grRoll, grCfg, grLadW };')(require);
const P = ['AirPods 5', '隨機花燭 帶活性保持花牌', '隨機紅皇后小苗', '隨機花燭小苗', '科培基 1 顆'].map(t => ({ t, ic: 'box' }));
const W = [60, 90, 250, 1650, 7950];
const ev = { gr: { on: true, games: ['rain', 'slot', 'wheel', 'plinko', 'fish', 'cross', 'mines', 'pump'], prizes: P } };
const priv = { p: 1000, w: W, nil: 0, gw: Object.fromEntries(ev.gr.games.map(m => [m, 10])), lm: 1.5 };
const N = 400000, safe = {}, lad = {}; let ns = 0, nl = 0, miss = 0, crash = 0, nil = 0;
for (let i = 0; i < N; i++) { const r = G.grRoll(ev, priv); if (!r) { miss++; continue; } const m = r.pub.mode; if (m === 'crash') crash++;
  if (['cross', 'mines', 'pump'].includes(m)) { nl++; const L = r.sec.L; if (L === 0) nil++; const t = P[r.pub.lvl[L - 1]] ? r.pub.lvl[L - 1] : -1; lad[t] = (lad[t] || 0) + 1; }
  else if (m === 'fish') { for (const x of r.sec.rods) { ns++; if (x.nil) nil++; safe[x.i] = (safe[x.i] || 0) + 1; } }
  else { ns++; if (r.pub.nil) nil++; safe[r.pub.i] = (safe[r.pub.i] || 0) + 1; } }
ok(miss === 0, '每一件得標都觸發（100%）');
ok(nil === 0, '沒有銘謝惠顧'); ok(crash === 0, '沒有開飛機');
const ps = i => (safe[i] || 0) / ns, pl = i => (lad[i] || 0) / nl;
[0, 1, 2, 3].forEach(i => { const r = pl(i) / ps(i); ok(Math.abs(r - 1.5) < (i < 2 ? .25 : .08), P[i].t + '：一定有獎 ' + (ps(i) * 100).toFixed(2) + '%、會爆 ' + (pl(i) * 100).toFixed(2) + '%（' + r.toFixed(2) + ' 倍）'); });
ok(Math.abs(ps(0) - .006) < .0012 && Math.abs(ps(3) - .165) < .004, '一定有獎的遊戲：AirPods ≈0.6%、花燭小苗 ≈16.5%');
const c = G.grLadW(G.grCfg(ev, priv)); ok(c.P.reduce((a, x) => a + x.w, 0) === 10000 && c.P[4].w === 6925, '會爆遊戲的比重總和不變（科培基 7950→6925）');
const c1 = G.grLadW(G.grCfg(ev, { ...priv, lm: 1 })); ok(c1.P[0].w === 60, '倍數 1＝不變（舊活動不受影響）');
console.log('PASS', pass, 'FAIL', fail);
