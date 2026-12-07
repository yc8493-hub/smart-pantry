const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'dist', 'index.html');
let html = fs.readFileSync(file, 'utf8');

if (html.includes('id="foodmate-static"')) {
  console.log('Static Foodmate page is already in dist/index.html');
  process.exit(0);
}

const head = `
    <meta name="description" content="Foodmate tracks food in the fridge, shows what expires within 7 days, and keeps today's calories, protein, carbs, and fat in view. Add or deduct items in one line, then undo. Data stays in this browser." />
    <meta property="og:title" content="Foodmate" />
    <meta property="og:description" content="A fridge and nutrition companion. Use food before it expires, log meals from what you have, and undo the last change. Inventory stays in this browser." />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary" />
    <script>document.documentElement.classList.add('js')</script>
    <style>
      html.js #foodmate-static { display: none !important; }
      #foodmate-static { box-sizing: border-box; max-width: 720px; margin: 0 auto; padding: 32px 20px 64px; color: #2c2c2c; font: 16px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #faf9f6; }
      #foodmate-static h1 { font-size: 32px; line-height: 1.2; margin: 0 0 8px; }
      #foodmate-static h2 { font-size: 20px; margin: 28px 0 8px; }
      #foodmate-static p, #foodmate-static li { margin: 0 0 8px; }
      #foodmate-static ul { padding-left: 20px; }
    </style>`;

const article = `
    <article id="foodmate-static">
      <h1>Foodmate</h1>
      <p>Foodmate is a fridge and nutrition companion. It shows food that should be used within 7 days, keeps today's calories, protein, carbs, and fat in view, and suggests one recipe from what is already in the fridge. The same app is available in English and Chinese.</p>
      <h2>Today</h2>
      <ul>
        <li>Use within 7 days lists fridge items that expire soon. Four items are shown first; the rest open from a small button.</li>
        <li>Weekly progress sits above today's calories. Goals for calories, protein, carbs, and fat can be edited. A warning appears when those macros do not add up to the calorie goal.</li>
        <li>AI meal ideas shows the single best recipe. More ideas stay behind a small button. Cooking asks for the amounts and your portion, then deducts only food already recorded in the fridge. Extra ingredients are listed and counted in nutrition, but they are not deducted.</li>
        <li>Undo puts the fridge and that meal back.</li>
      </ul>
      <h2>My Fridge</h2>
      <ul>
        <li>Search, add, edit, and remove fridge and freezer items. Each item shows the amount and expiration.</li>
        <li>One line accepts add or deduct, for example “Add 500 g chicken breast” or “Deduct 100 g chicken breast”. The app shows what it understood so the name, amount, unit, and intent can be corrected. If the intent is unclear, choose Add or Deduct. Stock never goes below zero, and the earliest expiring batch is used first. A deduction can optionally count as intake.</li>
        <li>Undo stays on this screen. The last fridge change remains available after a refresh until Undo is used.</li>
        <li>Receipt and packaging scans are free, five times a day. Voice, receipt, and scan sit at the lower right.</li>
      </ul>
      <h2>Saved in this browser</h2>
      <p>Inventory, meals, goals, language, scan count, and the 7-day recipe trial are stored in this browser. There is no account and no payment. Closing the page does not erase them.</p>
      <h2>Foodmate 冰箱助手</h2>
      <p>Foodmate 用来看冰箱里的食物、7 天内到期的食材，以及今天的热量、蛋白质、碳水和脂肪。食谱优先使用冰箱里还没过期的食材。界面可以在中文和英文之间切换。</p>
      <ul>
        <li>今天：7 天内到期的食材排在营养前面。先显示 4 项，其余用小按钮展开。本周进展在热量数字上方。热量和蛋白质、碳水、脂肪目标可以修改；三者加起来和热量目标不一致时会提示。</li>
        <li>食谱：只先展示最推荐的一道，其余收在小按钮后面。做菜前确认用量和自己的份数。只扣减冰箱里有记录的食材，额外食材会写出来并计入营养，但不会从库存扣减。撤销会把冰箱和这顿饭一起改回去。</li>
        <li>我的冰箱：可以搜索、添加、修改和删除冷藏或冷冻食材。同一行输入添加或扣减，例如“添加 500 克鸡胸肉”或“扣减 100 克鸡胸肉”。识别结果可以改名称、数量、单位和意图；意图不清楚时自己选择添加或扣减。库存不会变成负数，先扣最早到期的一批。扣减可以选择是否计入今天的摄入。</li>
        <li>撤销键一直在冰箱页上。最近一次冰箱改动会保存在这个浏览器里，刷新之后仍然可以撤销，直到按下撤销。</li>
        <li>小票和包装扫描每天免费 5 次。语音、小票和扫描在右下角。</li>
        <li>库存、饮食、目标、语言、扫描次数和 7 天食谱试用都保存在这个浏览器里，没有账号，也没有真实付款。</li>
      </ul>
    </article>`;

if (!html.includes('</head>')) {
  throw new Error('dist/index.html has no </head>, so the static page cannot be inserted.');
}

html = html.replace('</head>', `${head}\n  </head>`);
html = html.replace(/<noscript>[\s\S]*?<\/noscript>\s*/i, '');
html = html.replace('<div id="root"></div>', `${article}\n    <div id="root"></div>`);

if (!html.includes('id="foodmate-static"') || html.includes('enable JavaScript')) {
  throw new Error('Static page injection did not replace the JavaScript-only shell.');
}

fs.writeFileSync(file, html);
console.log('Inserted a readable Foodmate page into dist/index.html');
