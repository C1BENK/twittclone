// Post-process an Expo web export so the deployed site is installable as a PWA.
//
// The manifest, service worker, and icons live in mobile/public/ and are
// copied into the export automatically. This script only patches the
// generated index.html: link the manifest, add theme/apple meta tags, and
// register the service worker.
//
// Usage: node scripts/patch-web-pwa.mjs <export-output-dir>

import fs from "node:fs";
import path from "node:path";

const outputDir = process.argv[2];

if (!outputDir) {
  console.error("Usage: node scripts/patch-web-pwa.mjs <export-output-dir>");
  process.exit(1);
}

const indexPath = path.join(outputDir, "index.html");

if (!fs.existsSync(indexPath)) {
  console.error(`index.html not found in ${outputDir}`);
  process.exit(1);
}

let html = fs.readFileSync(indexPath, "utf8");

if (html.includes('rel="manifest"')) {
  console.log("index.html already patched for PWA.");
  process.exit(0);
}

const headInsert = [
  '<link rel="manifest" href="/manifest.webmanifest" />',
  '<meta name="theme-color" content="#000000" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
  '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />',
].join("\n  ");

if (!html.includes("</head>")) {
  console.error("index.html has no </head>; cannot inject PWA tags.");
  process.exit(1);
}

html = html.replace("</head>", `${headInsert}\n</head>`);

const registrationScript =
  "<script>if ('serviceWorker' in navigator) { window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); }</script>";

if (!html.includes("</body>")) {
  console.error("index.html has no </body>; cannot inject SW registration.");
  process.exit(1);
}

html = html.replace("</body>", `${registrationScript}\n</body>`);

fs.writeFileSync(indexPath, html);
console.log("index.html patched for PWA (manifest + service worker).");
