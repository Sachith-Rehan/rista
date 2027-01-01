"""Turn the Gemini photos in assets/scenes into web files in public/scenes, plus the bottle masks."""
import cv2, numpy as np
from PIL import Image
S, P = 'assets/scenes', 'public/scenes'
FL = ['orange', 'cola', 'cream-soda', 'prite', 'risto', 'rgb', 'soda', 'water']
for n in FL + ['lineup', 'omalpe']:
    im = Image.open(f'{S}/{n}.jpg').convert('RGB')
    im.save(f'{P}/{n}.webp', quality=82, method=5); w = 1600; im.resize((w, round(im.height * w / im.width)), 1).save(f'{P}/{n}-m.webp', quality=78, method=5)
def mask(n):
    im = cv2.imread(f'{S}/{n}.jpg'); im = cv2.resize(im, (1344, 756)); m = np.full(im.shape[:2], cv2.GC_BGD, np.uint8)
    y0, y1 = (60, 700) if n != 'water' else (95, 710)
    m[y0-10:y1+4, 572:772] = cv2.GC_PR_BGD; m[y0+4:y1, 592:752] = cv2.GC_PR_FGD; m[y0+130:y1-20, 610:734] = cv2.GC_FGD; m[y0+12:y0+130, 648:696] = cv2.GC_FGD
    cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    return ((m == 1) | (m == 3)).astype(np.float32)
def finish(a, name):
    b = (a > .5).astype(np.uint8); k, lab, st, _ = cv2.connectedComponentsWithStats(b); b = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    b = cv2.morphologyEx(b, cv2.MORPH_CLOSE, np.ones((15, 15))); b = cv2.morphologyEx(b, cv2.MORPH_OPEN, np.ones((13, 13)))
    # bottles are symmetric: average both sides for a clean outline
    row = [np.flatnonzero(r) for r in b]; L = np.array([r[0] if len(r) else np.nan for r in row]); R = np.array([r[-1] if len(r) else np.nan for r in row]); ok = ~np.isnan(L)
    sm = lambda v: cv2.GaussianBlur(cv2.medianBlur(v[ok].astype(np.float32).reshape(-1, 1), 5), (1, 7), 0).ravel()
    L[ok], R[ok] = sm(L), sm(R); X = np.arange(b.shape[1]); out = np.zeros(b.shape, np.float32)
    for y in np.flatnonzero(ok): out[y] = np.clip(np.minimum(X - L[y] + .5, R[y] - X + .5), 0, 1)
    soft = cv2.GaussianBlur(out, (0, 0), 16); cv2.imwrite(f'{P}/{name}.png', cv2.merge([np.zeros_like(out), soft * 255, out * 255]).astype(np.uint8))
    ys = np.flatnonzero(ok); print(name, 'y', ys[0], ys[-1], 'x', np.nanmin(L), np.nanmax(R)); return out
soft7 = [mask(n) for n in FL[:7]]; a = finish(np.mean(soft7, 0), 'mask'); w = np.zeros((756, 1344), np.float32)   # bubbles hide the water bottle's edge, so its outline is drawn by hand: (height, half width)
O = np.array([(101, 38), (104, 41), (148, 41), (152, 36), (165, 38), (180, 50), (200, 64), (222, 76), (245, 82), (280, 85), (420, 84), (600, 83), (670, 80), (690, 70), (701, 55)], float)
for y in range(101, 702): h = np.interp(y, O[:, 0], O[:, 1]); w[y] = np.clip(h - np.abs(np.arange(1344) - 672) + .5, 0, 1)
cv2.imwrite(f'{P}/mask-water.png', cv2.merge([np.zeros_like(w), cv2.GaussianBlur(w, (0, 0), 16) * 255, w * 255]).astype(np.uint8))
