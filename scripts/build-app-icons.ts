// Home-screen icons from public/app-icon.svg (run after changing it: pnpm app-icons).
// The art stays inside the central 80%, so one image serves as both "any" and "maskable".
import sharp from "sharp";

for (const [file, size] of [
  ["apple-touch-icon.png", 180],
  ["icon-192.png", 192],
  ["icon-512.png", 512],
] as const) {
  await sharp("public/app-icon.svg", { density: 300 }).resize(size, size).png().toFile(`public/${file}`);
  console.log(`public/${file}`);
}
