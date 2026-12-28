// 跨年場：重新套用說明卡片模板與小遊戲說明文字（倍數改寫成「幾倍」）
const admin = require('firebase-admin'); if (!admin.apps.length) admin.initializeApp();
const db = admin.firestore(), ID = 'l1tcN7JQDfkptNiHKaJb', mode = (process.env.IMG_PATHS || 'dry').trim();
(async () => { const ref = db.doc('lives/' + ID), d = (await ref.get()).data(); if (!d) return console.log('ERR no event');
  const html = require('fs').readFileSync(__dirname + '/tpl/live_nye_games.html', 'utf8');
  const txt = '跨年夜每一件得標都會觸發小遊戲（共 8 種），一定拿得到獎品！回饋轉蛋的大獎機率 3 倍、隨機小苗 5 倍；過馬路、挖寶、吹氣球中獎機率再 1.5 倍，但要記得收手。';
  console.log('OLD', /×/.test(d.html || '') ? 'html有×' : 'html無×', /×/.test(d.gr?.txt || '') ? 'txt有×' : 'txt無×');
  if (mode !== 'apply') return console.log('DRY_RUN');
  await ref.update({ html, 'gr.txt': txt, updatedAt: Date.now() });
  const n = (await ref.get()).data(); console.log('DONE', /×/.test(n.html) || /×/.test(n.gr.txt) ? '仍有×' : '已無×');
})().catch(e => console.log('ERR', e.message));
