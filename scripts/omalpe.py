"""Puts the real Rista logo on the three bottles in the Omalpe photo (the AI photo had spelled it "Ristar").
Reads assets/scenes/omalpe-v1.jpg, writes assets/scenes/omalpe.jpg and its web files."""
import cv2, numpy as np
from PIL import Image
S, P = 'assets/scenes', 'public/scenes'; im = cv2.imread(f'{S}/omalpe-v1.jpg').astype(np.float32)
L = np.array(Image.open('public/rista-logo.png').convert('RGBA'))[..., 3].astype(np.float32)/255; ys, xs = np.flatnonzero(L.max(1) > .5), np.flatnonzero(L.max(0) > .5); L = L[ys[0]:ys[-1]+1, xs[0]:xs[-1]+1]
# old lettering to remove (box), new logo's left, top, width, ink colour (BGR) and whether it has the white outline
for box, x, y, w, ink, edge in (((1318, 652, 1430, 712), 1321, 655, 108, (92, 30, 24), 1), ((1634, 656, 1756, 720), 1638, 659, 116, (92, 30, 24), 1), ((1934, 655, 2036, 710), 1937, 657, 100, (198, 182, 172), 0)):
    x0, y0, x1, y1 = box; r = im[y0-12:y1+12, x0-12:x1+12]; g = r.astype(np.uint8); hsv = cv2.cvtColor(g, cv2.COLOR_BGR2HSV); h, s, v = [q.astype(int) for q in cv2.split(hsv)]
    if edge: old = ((s < 120) & (v > 95)) | ((h > 100) & (h < 135) & (s > 90) & (v > 45))
    else: old = (s < 120) & (v > 85)
    old[:12] = old[-12:] = False; old[:, :12] = old[:, -12:] = False; old = cv2.morphologyEx(old.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5))); k, lab, st, _ = cv2.connectedComponentsWithStats(old); old = np.isin(lab, [q for q in range(1, k) if st[q, 4] > 25]).astype(np.uint8); old = cv2.dilate(old, np.ones((6, 6)))
    clean = cv2.inpaint(g, old, 4, cv2.INPAINT_TELEA).astype(np.float32); n = np.random.default_rng(2).normal(0, 2, r.shape[:2])[..., None]; r[:] = np.where(old[..., None] > 0, clean+n, r)
    K = 4; H = round(w*L.shape[0]/L.shape[1]); big = cv2.resize(L, (w*K, H*K), interpolation=cv2.INTER_AREA if L.shape[1] > w*K else cv2.INTER_CUBIC); big = cv2.copyMakeBorder(big, 8*K, 8*K, 8*K, 8*K, cv2.BORDER_CONSTANT)
    rim = cv2.dilate(big, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5*K, 5*K))); dn = lambda a: np.clip(cv2.GaussianBlur(cv2.resize(a, (w+16, H+16), interpolation=cv2.INTER_AREA), (0, 0), .42), 0, 1)[..., None]
    e = np.s_[y-8:y+H+8, x-8:x+w+8]; light = np.linspace(.92, 1.06, w+16)[None, :, None]; t = im[e]
    if edge: a = dn(rim); t = t*(1-a) + np.array([196, 190, 196])*light*a
    a = dn(big)*.97; im[e] = t*(1-a) + np.array(ink)*light*a + np.random.default_rng(3).normal(0, 2, t.shape[:2])[..., None]*dn(rim)
out = np.clip(im, 0, 255).astype(np.uint8); cv2.imwrite(f'{S}/omalpe.jpg', out, [1, 96]); q = Image.fromarray(out[..., ::-1]); q.save(f'{P}/omalpe.webp', quality=82, method=5); q.resize((1600, 900), 1).save(f'{P}/omalpe-m.webp', quality=78, method=5); print(L.shape)
