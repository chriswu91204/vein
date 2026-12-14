// 真實感的測試資料：母株、側芽、實生苗批次、外部親本
const now = Date.now(), iso = t => new Date(t).toISOString();
const img = n => 'm/xmas/muchlis.jpg';
const P = {};
const mk = (id, o) => { P['shops/S1/plants/' + id] = { shop: 'S1', status: 'keep', listed: false, createdAt: iso(now - 9e8 + Object.keys(P).length * 1e6), photoCount: 2, lastPhotoAt: iso(now - 864e5 * 3), thumb: img(), coverThumb: img(), media: [{ type: 'image', url: img(), thumb: img() }], ...o }; };
mk('M1', { code: 'AN-SWL-00101', kind: 'mother', species: 'Anthurium warocqueanum', cultivar: 'Queen Dark', cross: '' });
mk('M2', { code: 'AN-SWL-00102', kind: 'mother', species: 'Anthurium crystallinum', cultivar: 'Silver', cross: '' });
mk('M3', { code: 'AN-SWL-00103', kind: 'mother', species: 'Anthurium Red Queen', cultivar: 'Red Queen 2.0', cross: '', status: 'available', listed: true, price: 18000 });
for (let i = 1; i <= 3; i++) mk('U' + i, { code: 'AN-SWL-00101-S0' + i, kind: 'pup', species: 'Anthurium warocqueanum', cultivar: 'Queen Dark', momId: 'M1', momCode: 'AN-SWL-00101', parentId: 'M1', parentCode: 'AN-SWL-00101', status: i === 1 ? 'available' : 'keep', listed: i === 1, price: i === 1 ? 6800 : null });
for (let i = 1; i <= 6; i++) mk('B' + i, { code: 'AN-SWL-0011' + i, kind: 'seedling', species: 'Anthurium Red Queen', cultivar: '', momId: 'M3', momCode: 'AN-SWL-00103', dadId: 'M2', dadCode: 'AN-SWL-00102', cross: 'Red Queen 2.0 × Silver', batch: 'bt1', tags: ['實生苗'], status: i < 3 ? 'available' : 'keep', listed: i < 3, price: i < 3 ? 1500 : null });
mk('X1', { code: 'AN-SWL-00120', kind: 'seedling', species: 'Anthurium papillilaminum', momCode: 'Papi RL', dadCode: 'Dark Phoenix', momExt: { name: 'Papi RL' }, dadExt: { name: 'Dark Phoenix' }, cross: 'Papi RL × Dark Phoenix' });
module.exports = { docs: { 'shops/S1': { name: 'SlowLeaf', owner: 'S1', shipOpts: [{ k: '711', n: '7-11', fee: 60 }] }, 'site/sellers': { approved: { S1: { at: 1 } } }, 'site/verified': { uids: { S1: true } }, ...P } };
