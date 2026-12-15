// Post-process an Expo web export so icon fonts survive Vercel deploys.
//
// Problem: Expo bundles vector-icon fonts under
//   assets/node_modules/@expo/vector-icons/.../Fonts/*.ttf
// and the Vercel CLI refuses to upload any path containing a `node_modules`
// segment, so the fonts are missing in production and icons render as
// empty boxes (the SPA rewrite answers the .ttf request with index.html).
//
// Fix: copy every bundled font to assets/fonts/ (no `node_modules` segment)
// and rewrite the font URLs inside the JS bundles to the new location.
//
// Usage: node scripts/patch-web-fonts.mjs <export-output-dir>

import fs from "node:fs";
import path from "node:path";

const outputDir = process.argv[2];

if (!outputDir) {
  console.error("Usage: node scripts/patch-web-fonts.mjs <export-output-dir>");
  process.exit(1);
}

const FONT_EXTENSIONS = new Set([".ttf", ".otf", ".woff", ".woff2"]);

const walk = (dir) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(fullPath));
    else if (entry.isFile()) files.push(fullPath);
  }

  return files;
};

const toUrlPath = (fullPath) =>
  "/" + path.relative(outputDir, fullPath).split(path.sep).join("/");

const allFiles = walk(outputDir);
const fontFiles = allFiles.filter(
  (file) =>
    FONT_EXTENSIONS.has(path.extname(file).toLowerCase()) &&
    !toUrlPath(file).startsWith("/assets/fonts/")
);

if (fontFiles.length === 0) {
  console.log("No bundled fonts found to patch.");
  process.exit(0);
}

const fontsDir = path.join(outputDir, "assets", "fonts");
fs.mkdirSync(fontsDir, { recursive: true });

const replacements = new Map();

for (const fontFile of fontFiles) {
  const target = path.join(fontsDir, path.basename(fontFile));
  fs.copyFileSync(fontFile, target);
  replacements.set(toUrlPath(fontFile), toUrlPath(target));
  console.log(`font: ${toUrlPath(fontFile)} -> ${toUrlPath(target)}`);
}

const textFiles = allFiles.filter((file) =>
  [".js", ".html", ".json", ".css"].includes(path.extname(file).toLowerCase())
);

let patchedFiles = 0;

for (const file of textFiles) {
  let content = fs.readFileSync(file, "utf8");
  const original = content;

  for (const [from, to] of replacements) {
    content = content.split(from).join(to);
  }

  if (content !== original) {
    fs.writeFileSync(file, content);
    patchedFiles += 1;
  }
}

console.log(
  `Patched ${replacements.size} font URL(s) in ${patchedFiles} file(s).`
);
