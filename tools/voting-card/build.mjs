// Bundles the card into one offline HTML file, then renders its own stills in headless Chrome.
//   node build.mjs           full build (needs Playwright)
//   node build.mjs --fast    reuse the stills from the last full build
import { build } from "esbuild";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), out = join(here, "../../VOTING_CARD.html"), cache = join(here, "dist/stills.json");
const read = (f) => readFileSync(join(here, f), "utf8");
const FONTS = [["Outfit", "outfit", 400], ["Outfit", "outfit", 500], ["Outfit", "outfit", 600], ["JetBrains Mono", "jetbrains-mono", 500], ["JetBrains Mono", "jetbrains-mono", 700], ["Chakra Petch", "chakra-petch", 500], ["Chakra Petch", "chakra-petch", 600], ["Rajdhani", "rajdhani", 500], ["Rajdhani", "rajdhani", 600], ["Marcellus", "marcellus", 400], ["Grenze Gotisch", "grenze-gotisch", 600], ["Spectral", "spectral", 500]];
const faces = FONTS.map(([n, d, w]) => `@font-face{font-family:"${n}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${readFileSync(join(here, `node_modules/@fontsource/${d}/files/${d}-latin-${w}-normal.woff2`)).toString("base64")}) format("woff2")}`).join("\n");
const js = (await build({ entryPoints: [join(here, "src/main.js")], bundle: true, minify: true, format: "iife", target: "es2022", write: false, legalComments: "none" })).outputFiles[0].text.replaceAll("</script", "<\\/script");
const page = (stills) => read("src/page.html").replace("/*CSS*/", () => read("src/page.css").replace("/*FONTS*/", () => faces)).replace("/*STILLS*/", () => `window.STILLS=${JSON.stringify(stills)}`).replace("/*JS*/", () => js);

let stills = existsSync(cache) ? JSON.parse(readFileSync(cache, "utf8")) : {};
writeFileSync(out, page(stills));
if (!process.argv.includes("--fast")) {
  const { chromium } = createRequire(import.meta.url)("playwright");
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 1000 } });
  await p.goto(pathToFileURL(out).href);
  await p.addStyleTag({ content: "#stage{height:720px!important}#hud{display:none!important}" });
  stills = {};
  for (const id of ["obsidian", "rime", "gilded", "tide", "storm", "codex"]) for (const view of ["battle", "sea"]) {
    const shot = await p.evaluate(([id, view]) => {
      window.__hold = true; window.__card.set(id, view); window.__card.at(3); window.__card.renderOnce();
      const g = document.querySelector("#gl"), cut = (w, h, q) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(g, 0, 0, w, h); return c.toDataURL("image/jpeg", q); };
      return [cut(960, 540, 0.8), cut(400, 225, 0.8)];
    }, [id, view]);
    stills[`${id}-${view}`] = shot[0];
    if (view === (id === "storm" ? "sea" : "battle")) stills[`${id}-thumb`] = shot[1];
  }
  await b.close();
  mkdirSync(join(here, "dist"), { recursive: true });
  writeFileSync(cache, JSON.stringify(stills));
  writeFileSync(out, page(stills));
}
console.log(`VOTING_CARD.html ${(readFileSync(out).length / 1048576).toFixed(2)} MB`);
