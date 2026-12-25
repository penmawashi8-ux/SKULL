// ゲームのアイコン（SVG）を、動画に貼るための PNG にする: node icons.cjs <出力先>
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const D = path.join(__dirname, '../../../hub/public/icons'), O = process.argv[2]; fs.mkdirSync(O, { recursive: true });
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 320, height: 320 } });
  for (const f of fs.readdirSync(D).filter((f) => /\.svg$/.test(f))) { await p.setContent(`<body style="margin:0"><img style="width:320px;height:320px;display:block" src="data:image/svg+xml;base64,${fs.readFileSync(path.join(D, f)).toString('base64')}">`); await p.waitForTimeout(30); await p.screenshot({ path: path.join(O, f.replace('.svg', '.png')), omitBackground: true }); }
  await b.close(); })();
