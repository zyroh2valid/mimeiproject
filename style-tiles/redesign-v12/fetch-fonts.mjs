/* Fetches the prototype fonts (all SIL OFL 1.1, from Google Fonts) into ./fonts and writes fonts.css.
   Prototype only: a real build self-hosts them in assets/fonts with their licence files.
     node style-tiles/redesign-v12/fetch-fonts.mjs                         the whole set
     node style-tiles/redesign-v12/fetch-fonts.mjs --one "Family:wght@700" out.woff2 ["text to subset to"]  */
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

/* Japanese is fetched as a subset: every kana, and the kanji the frames may use. */
const KANA = 'ぁあぃいぅうぇえぉおかがきぎくぐけげこごさざしじすずせぜそぞただちぢっつづてでとどなにぬねのはばぱひびぴふぶぷへべぺほぼぽまみむめもゃやゅゆょよらりるれろわをんァアィイゥウェエォオカガキギクグケゲコゴサザシジスズセゼソゾタダチヂッツヅテデトドナニヌネノハバパヒビピフブプヘベペホボポマミムメモャヤュユョヨラリルレロワヲンヴー・「」、。！？';
const KANJI = '未明夜前変数授業手順説明書端末次開進捗今月光学眠街準備条件分岐関世界通信整理保存卒制作第一二三四五六七八九十章節龍印済完了現在地読実行出力検索目索引看板骨薔薇翼硝子破片夢東京新電気無線案内入口注意時刻分秒火水木金土日年課回始終続戻閉点灯雨雪氷空星雲影音静闇暁朝深校生記録色青白黒赤紫銀鏡窓扉塔橋駅線人心魂死花彼岸葉風雷炎石鉄刃力大小高中北南西都市町区通路番号室店営休見聞言語文字名問答正有無可定確認';
const JP = KANA + KANJI + '0123456789';
const JP_RANGE = 'U+3000-30FF, U+4E00-9FFF, U+FF00-FFEF';

const FONTS = [
  { family: 'Cinzel', spec: 'Cinzel:wght@400..900', file: 'cinzel.woff2', weight: '400 900' },
  { family: 'Unbounded', spec: 'Unbounded:wght@200..900', file: 'unbounded.woff2', weight: '200 900' },
  { family: 'Anta', spec: 'Anta', file: 'anta.woff2', weight: '400' },
  { family: 'Michroma', spec: 'Michroma', file: 'michroma.woff2', weight: '400' },
  { family: 'Doto', spec: 'Doto:wght@100..900', file: 'doto.woff2', weight: '100 900' },
  { family: 'Herr Von Muellerhoff', spec: 'Herr Von Muellerhoff', file: 'herr-von-muellerhoff.woff2', weight: '400' },
  { family: 'La Belle Aurore', spec: 'La Belle Aurore', file: 'la-belle-aurore.woff2', weight: '400' },
  { family: 'Pirata One', spec: 'Pirata One', file: 'pirata-one.woff2', weight: '400' },
  { family: 'Dela Gothic One', spec: 'Dela Gothic One', file: 'dela-gothic-one-jp.woff2', weight: '400', text: JP },
  { family: 'Shippori Mincho', spec: 'Shippori Mincho:wght@800', file: 'shippori-mincho-800-jp.woff2', weight: '800', text: JP },
  { family: 'Zen Antique', spec: 'Zen Antique', file: 'zen-antique-jp.woff2', weight: '400', text: JP },
  { family: 'DotGothic16', spec: 'DotGothic16', file: 'dotgothic16-jp.woff2', weight: '400', text: JP },
  { family: 'Noto Sans JP', spec: 'Noto Sans JP:wght@500', file: 'noto-sans-jp-500.woff2', weight: '500', text: JP },
];

export async function getFont(spec, text) {
  let url = `https://fonts.googleapis.com/css2?family=${spec.replace(/ /g, '+')}`;
  if (text) url += `&text=${encodeURIComponent(text)}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${spec}: css ${res.status}`);
  const css = await res.text();
  const blocks = [...css.matchAll(/(?:\/\*\s*([\w-]+)\s*\*\/\s*)?@font-face\s*\{[^}]*?src:\s*url\(([^)]+)\)/g)];
  const pick = blocks.find(b => b[1] === 'latin') || blocks[blocks.length - 1];
  if (!pick) throw new Error(`${spec}: no src in the css`);
  const bin = await fetch(pick[2]);
  if (!bin.ok) throw new Error(`${spec}: font ${bin.status}`);
  return Buffer.from(await bin.arrayBuffer());
}

const args = process.argv.slice(2);
if (args[0] === '--one') {
  const buf = await getFont(args[1], args[3]);
  fs.writeFileSync(path.resolve(args[2]), buf);
  console.log(args[2], buf.length);
} else {
  const dir = path.join(here, 'fonts');
  fs.mkdirSync(dir, { recursive: true });
  let css = '/* Prototype fonts for the v12 frames (SIL OFL 1.1, fetched by fetch-fonts.mjs). */\n';
  for (const f of FONTS) {
    try {
      const buf = await getFont(f.spec, f.text);
      fs.writeFileSync(path.join(dir, f.file), buf);
      css += `@font-face { font-family: '${f.family}'; font-style: normal; font-weight: ${f.weight}; font-display: block; ` +
        `src: url('/style-tiles/redesign-v12/fonts/${f.file}') format('woff2');${f.text ? ` unicode-range: ${JP_RANGE};` : ''} }\n`;
      console.log('ok  ', f.file, buf.length);
    } catch (e) {
      console.log('FAIL', f.file, e.message);
    }
  }
  fs.writeFileSync(path.join(here, 'fonts.css'), css);
}
