// node engine/build.js path/to/pokemon-showdown   ->   public/duel.js
const path = require("path"), fs = require("fs"); let es; for (const p of ["esbuild", "/opt/npm-tools/node_modules/esbuild"]) try { es = require(p); break; } catch {}
const PS = path.resolve(process.argv[2]), here = __dirname, src = f => fs.readFileSync(f, "utf8"), P = (...a) => path.join(PS, ...a);
const DATA = { abilities: 1, conditions: 1, "formats-data": 1, items: 1, moves: 1, natures: 1, pokedex: 1, rulesets: 1, scripts: 1, typechart: 1, aliases: 1 };
const must = (s, a, b) => { if (!s.includes(a)) throw new Error("engine changed: " + a); return s.replaceAll(a, b); };
es.build({ stdin: { contents: src(path.join(here, "entry.ts")), resolveDir: P("sim"), loader: "ts", sourcefile: "entry.ts" }, bundle: true, minify: true, keepNames: false, format: "iife", globalName: "Duel", platform: "browser", target: "es2022", outfile: path.join(here, "../public/duel.js"), logLevel: "warning",
  banner: { js: "/* Battle engine from Pokemon Showdown (https://github.com/smogon/pokemon-showdown), commit b2d17ff3dde479d63e550587d7f6803c95e1fd22.\n" + src(P("LICENSE")).replace(/\*\//g, "") + "*/" },
  plugins: [{ name: "browser", setup(b) {
    b.onResolve({ filter: /^\.\/boundless$/ }, () => ({ path: path.join(here, "boundless.ts") }));
    b.onResolve({ filter: /^ts-chacha20$/ }, () => ({ path: "chacha", namespace: "stub" })); b.onResolve({ filter: /^(fs|path|node:.*|os|crypto)$/ }, a => ({ path: a.path, namespace: "stub" }));
    b.onResolve({ filter: /^\.\.\/lib$/ }, () => ({ path: P("lib/utils.ts") }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, a => ({ contents: a.path === "path" ? "export const resolve=(...a)=>a.join('/'),join=resolve;export default{resolve,join}" : a.path === "chacha" ? "export class Chacha20{constructor(){throw new Error('not used')}}" : "export default {};export const readdirSync=()=>[];export const isDeepStrictEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b)", loader: "js" }));
    b.onLoad({ filter: /sim\/dex\.ts$/ }, a => { let s = src(a.path); s = must(s, "require(filePath)", "__data(filePath)"); s = must(s, "require(path.resolve(DATA_DIR, 'aliases'))", "__data('/aliases')");
      const imp = Object.keys(DATA).map((k, i) => `import * as __d${i} from '../data/${k}';`).join("\n") + `\nconst __T: any = {${Object.keys(DATA).map((k, i) => `'${k}': __d${i}`)}, learnsets: {Learnsets: {}}, pokemongo: {PokemonGoData: {}}};\nconst __data = (f: string): any => { const k = String(f).split('/').pop()!; if (!__T[k]) throw Object.assign(new Error('no ' + f), {code: 'MODULE_NOT_FOUND'}); return __T[k]; };\n`;
      return { contents: "const __dirname='';\n" + imp + s, loader: "ts" }; });
    b.onLoad({ filter: /sim\/dex-formats\.ts$/ }, a => { let s = src(a.path); s = must(s, "require(`${__dirname}/../config/custom-formats`).Formats", "[]"); s = must(s, "require(`${__dirname}/../config/formats`).Formats", "[{section:'Boundless',name:'[Gen 9] Boundless',mod:'gen9',ruleset:['Cancel Mod','HP Percentage Mod','Endless Battle Clause']}]"); return { contents: "const __dirname='';\n" + s, loader: "ts" }; });
    b.onLoad({ filter: /sim\/dex-text\.ts$/ }, a => ({ contents: src(a.path).replace(/return require\(filePath\)\[exportName\];/, "return {} as any;").replace(/__dirname/g, "''"), loader: "ts" }));
    b.onLoad({ filter: /sim\/teams\.ts$/ }, a => ({ contents: src(a.path).replace(/require\(`[^`]*`\)/g, "({} as any)"), loader: "ts" }));
  } }] }).then(() => { const f = path.join(here, "../public/duel.js"), z = require("zlib").gzipSync(fs.readFileSync(f)).length; console.log("duel.js", fs.statSync(f).size, "bytes,", z, "compressed"); }).catch(e => { console.error(String(e.message).slice(0, 1500)); process.exit(1); });
