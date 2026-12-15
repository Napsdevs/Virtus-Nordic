/**
 * Bakes a still of each live demo for the homepage hero.
 *
 *   TOOLS=<folder whose node_modules has playwright and sharp> \
 *     node art-source/bake-demo-plates.cjs [http://localhost:4616] [id ...]
 *
 * Opens each demo alone on the bench (/lab/demo?app=<id>&bare=1&auto=0) at the
 * stage's own 390 x 844, lets it settle, and saves the glass at 1.5x
 * (585 x 1266, the size the hero's textures have always had) to
 * app/public/lab-textures/<id>.webp. The chassis furniture (island, gloss,
 * rounded corners) is hidden: the hero draws its own.
 *
 * The older bake.mjs did the same for the hand-built hero screens, which no
 * longer exist.
 */
const path = require("node:path");
const { createRequire } = require("node:module");
const req = createRequire(path.join(process.env.TOOLS || process.cwd(), "node_modules") + path.sep);
const { chromium } = req("playwright");
const sharp = req("sharp");

const [origin = "http://localhost:4616", ...only] = process.argv.slice(2);
const IDS = ["guf-kugler", "cutting-corner", "nordkaj", "el-service", "fysioterapi"];
const OUT = path.resolve(__dirname, "../app/public/lab-textures");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  const ctx = await browser.newContext({
    viewport: { width: 900, height: 1000 },
    deviceScaleFactor: 1.5,
  });
  for (const id of only.length ? only : IDS) {
    const page = await ctx.newPage();
    await page.goto(`${origin}/lab/demo?app=${id}&bare=1&auto=0&w=390`, { waitUntil: "networkidle" });
    await page.addStyleTag({
      content:
        ".vn-phone__island,.vn-phone__gloss,.k-pointer{display:none!important}" +
        ".vn-phone__glass{border-radius:0!important}",
    });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2500);
    const png = await page.locator(".vn-phone__glass").screenshot({ type: "png" });
    const file = path.join(OUT, `${id}.webp`);
    const info = await sharp(png).resize(585, 1266, { fit: "fill" }).webp({ quality: 78 }).toFile(file);
    console.log(id, `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} kB`);
    await page.close();
  }
  await browser.close();
})();
