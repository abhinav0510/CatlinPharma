"""Helper of pack.mjs: black and white render -> fixed part and brand part, as PNG"""
import glob, os, sys
import numpy as np
import OpenImageIO as oiio
args = sys.argv[sys.argv.index('--') + 1:]; folder, wanted = args[0], args[1:]
def read(p): i = oiio.ImageInput.open(p); a = i.read_image(oiio.FLOAT); i.close(); return a
def curve(x):  # a soft shoulder keeps highlights on white board from burning out, then sRGB
    x = np.maximum(x, 0); k = 0.72; x = np.where(x > k, k + (1 - k) * (1 - np.exp(-(x - k) / (1 - k))), x)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 1e-8) ** (1 / 2.4) - 0.055)
def write(p, a):
    a = (np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8); o = oiio.ImageOutput.create(p); o.open(p, oiio.ImageSpec(a.shape[1], a.shape[0], 4, oiio.UINT8)); o.write_image(a); o.close()
for black in glob.glob(os.path.join(folder, '*.black.exr')):
    name = os.path.basename(black)[:-10]
    if wanted and not any(name == w or (w == 'hero' and name.startswith('hero-')) for w in wanted): continue
    b, w = read(black), read(black.replace('.black.', '.white.')); a = np.clip(b[..., 3:4], 0, 1)
    # Clear film is mostly transparent and its transparency is not denoised: even it out, away from outlines
    q = np.pad(np.concatenate([a, b[..., :3], w[..., :3]], -1), ((2, 2), (2, 2), (0, 0)), mode='edge'); st = np.stack([q[2 + y:q.shape[0] - 2 + y, 2 + x:q.shape[1] - 2 + x] for y in range(-2, 3) for x in range(-2, 3)]); mean = st.mean(0); calm = (st[..., 0].max(0) < 0.93) & (st[..., 0].min(0) > 0.02); m = calm[..., None]
    a = np.where(m, mean[..., :1], a); b = np.concatenate([np.where(m, mean[..., 1:4], b[..., :3]), a], -1); w = np.concatenate([np.where(m, mean[..., 4:7], w[..., :3]), a], -1); safe = np.maximum(a, 1e-4)
    light = np.maximum(0, (w[..., :3] - b[..., :3])).mean(-1, keepdims=True)
    # Light that bounces from the coloured parts to white ones: kept, but mostly made neutral, or white board looks dyed
    own = light / np.maximum(w[..., :3].mean(-1, keepdims=True), 1e-4); own = np.clip((own - 0.35) / 0.4, 0, 1); own = own * own * (3 - 2 * own)
    solid = np.clip(b[..., :3] + light * (1 - own) * 0.7, 0, None); light = light * (own + (1 - own) * 0.3)
    # On an outline a pixel is half object, half nothing; take its colour from the solid pixel beside it
    p = np.pad(a[..., 0], 1, mode='edge'); near = np.stack([p[1 + y:p.shape[0] - 1 + y, 1 + x:p.shape[1] - 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1)]); line = ((near.max(0) - near.min(0)) > 0.25) & (a[..., 0] < 0.985)
    def mend(v):
        v = v / safe; ok = (~line & (a[..., 0] > 0.6)).astype(np.float32)
        for _ in range(2):
            q = np.pad(v * ok[..., None], ((1, 1), (1, 1), (0, 0))); o = np.pad(ok, 1); n = sum(o[1 + y:o.shape[0] - 1 + y, 1 + x:o.shape[1] - 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1)); c = sum(q[1 + y:q.shape[0] - 1 + y, 1 + x:q.shape[1] - 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1))
            f = line & (ok == 0) & (n > 0); v = np.where(f[..., None], c / np.maximum(n, 1)[..., None], v); ok = np.where(f, 1, ok)
        return v
    fixed = curve(mend(solid) * 1.18); light = mend(light) * a
    shade = black.replace('.black.', '.shadow.')
    if os.path.exists(shade):
        s = np.clip((np.clip(read(shade)[..., 3:4], 0, 1) - a) / np.maximum(1 - a, 1e-3), 0, 1); p = np.pad(a[..., 0], 2, mode='edge'); near = np.stack([p[2 + dy:p.shape[0] - 2 + dy, 2 + dx:p.shape[1] - 2 + dx] for dy in (-2, 0, 2) for dx in (-2, 0, 2)])
        good = ((near.max(0) - near.min(0)) < 0.06) & (a[..., 0] < 0.97); s = np.where(good, s[..., 0], 0); ok = good.astype(np.float32)
        for _ in range(8): # close the gap along the outline with the shadow next to it
            ps, po = np.pad(s * ok, 1), np.pad(ok, 1); sm = sum(ps[1 + y:ps.shape[0] - 1 + y, 1 + x:ps.shape[1] - 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1)); cn = sum(po[1 + y:po.shape[0] - 1 + y, 1 + x:po.shape[1] - 1 + x] for y in (-1, 0, 1) for x in (-1, 0, 1))
            fill = (ok == 0) & (cn > 0); s = np.where(fill, sm / np.maximum(cn, 1), s); ok = np.where(fill, 1, ok)
        h, wd = s.shape; yy, xx = np.mgrid[0:h, 0:wd]; edge = np.minimum(np.minimum(xx, wd - 1 - xx) / (wd * 0.09), np.minimum(yy, h - 1 - yy) / (h * 0.09)); s = s * np.clip(edge, 0, 1) * 0.8 # never a hard edge at the border of the picture
        total = a + (1 - a) * s[..., None]; fixed = fixed * a / np.maximum(total, 1e-4); a = total
    # the glossy layer takes a little light from the pigment, so full light on the pigment is below 1
    tint = curve(light * 1.05); tint = np.clip((tint - 0.03) / 0.97, 0, 1)
    # The browser paints the colour OVER the fixed picture (plain transparency, no blend modes). Solve for the two layers that give
    # fixed + colour x light; where a highlight is brighter than that allows, the colour gives way, as it does on real lacquer.
    solid = fixed * a; k = np.minimum(tint, np.clip(0.985 - solid.max(-1, keepdims=True), 0, 1)); a = np.maximum(a, k)
    under = np.clip(1 - (1 - a) / (1 - k), 0, 1); fixed = solid / np.maximum((1 - k) * under, 1e-4)
    write(os.path.join(folder, name + '.fixed.png'), np.concatenate([fixed, under], -1)); write(os.path.join(folder, name + '.tint.png'), np.concatenate([np.ones_like(fixed), k], -1))
