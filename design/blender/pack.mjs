// Turns the renders of pharma.py into the pictures of the website: client/public/3d
//   <name>.webp       everything that does not depend on the brand colour
//   <name>.tint.webp  how much light of the brand colour reaches each pixel, as transparency
//   hero/NN.webp      one frame of the opening strip; four grey pictures in one: fixed | transparency / tint | -
// usage: node design/blender/pack.mjs <folder with the .exr files> [name ...]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.resolve(import.meta.dirname, '../..');
const sharp = createRequire(path.join(root, 'client/package.json'))('sharp');
const [, , folder, ...wanted] = process.argv;
const blender = process.env.BLENDER || 'blender';
const out = path.join(root, 'client/public/3d');
fs.mkdirSync(path.join(out, 'hero'), { recursive: true });

// Blender reads the .exr files and does the arithmetic on linear light
execFileSync(blender, ['-b', '-P', path.join(import.meta.dirname, 'split.py'), '--', path.resolve(folder), ...wanted], { stdio: ['ignore', 'ignore', 'inherit'] });
for (const file of fs.readdirSync(folder).filter((f) => f.endsWith('.fixed.png'))) {
  const name = file.slice(0, -'.fixed.png'.length);
  if (wanted.length && !wanted.some((w) => name === w || (w === 'hero' && name.startsWith('hero-')))) continue;
  const fixed = sharp(path.join(folder, file)), tint = sharp(path.join(folder, `${name}.tint.png`));
  const { width, height } = await fixed.metadata();
  if (name.startsWith('hero-')) {
    const [f, t] = await Promise.all([fixed, tint].map((image) => image.clone().ensureAlpha().raw().toBuffer()));
    const grey = Buffer.alloc(width * height * 4);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4, to = y * width * 2 + x;
      grey[to] = Math.round(0.21 * f[from] + 0.72 * f[from + 1] + 0.07 * f[from + 2]);
      grey[to + width] = f[from + 3];
      grey[to + width * height * 2] = t[from + 3];
    }
    await sharp(grey, { raw: { width: width * 2, height: height * 2, channels: 1 } })
      .webp({ quality: 74, effort: 6 }).toFile(path.join(out, 'hero', `${name.slice(5)}.webp`));
  }
  if (!name.startsWith('hero-') || name === 'hero-00') {
    const still = name.startsWith('hero-') ? 'hero' : name;
    await fixed.clone().webp({ quality: 84, alphaQuality: 85, effort: 6 }).toFile(path.join(out, `${still}.webp`));
    await tint.clone().webp({ quality: 10, alphaQuality: 90, effort: 6 }).toFile(path.join(out, `${still}.tint.webp`));
    console.log(still, width, height, Math.round(fs.statSync(path.join(out, `${still}.webp`)).size / 1024), '+', Math.round(fs.statSync(path.join(out, `${still}.tint.webp`)).size / 1024), 'KB');
  }
}
