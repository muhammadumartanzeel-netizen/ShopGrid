import fs from "node:fs/promises";
import sharp from "sharp";
const source = await fs.readFile("src/app/App.tsx", "utf8");
// The React mark is the single master; export the same SVG geometry for native assets.
const svg = source
  .match(/<svg[\s\S]*?<\/svg>/)?.[0]
  .replace(' aria-hidden="true"', "")
  .replaceAll("stopColor=", "stop-color=");
if (!svg) throw new Error("ShopGrid SVG master was not found");
await fs.mkdir("assets", { recursive: true });
await fs.writeFile("public/shopgrid-icon.svg", svg);
const raster = (size, path) => sharp(Buffer.from(svg)).resize(size, size).png().toFile(path);
await Promise.all([
  raster(1024, "assets/icon-only.png"),
  raster(1024, "public/shopgrid-icon.png"),
  raster(64, "public/favicon.png"),
  raster(180, "public/apple-touch-icon.png"),
]);
console.log("Generated SVG master, 1024px native icon, favicon, and Apple touch icon.");
