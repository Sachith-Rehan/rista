"""Builds the Stock Rista fridge from the line-up photo: a clear view (fridge.webp) and a fogged-glass view (fridge-fog.webp)."""
import cv2, numpy as np, sys
rng = np.random.default_rng(4); W, H = 1800, 1940
L = cv2.imread('assets/scenes/lineup.jpg').astype(np.float32)/255; lh, lw = L.shape[:2]
m = cv2.imread('public/scenes/mask.png')[..., 2]; ys, xs = np.where(m > 127); m = m[ys.min():ys.max()+1, xs.min():xs.max()+1].astype(np.float32)/255
CX = (.1203, .2475, .3737, .5002, .6268, .7522, .8795)
def bottle(i):
    cx = CX[i]*lw; y0, y1 = int(.092*lh), int(.909*lh); x0, x1 = int(cx-.052*lw), int(cx+.052*lw); c = L[y0:y1, x0:x1]
    g = np.full(c.shape[:2], cv2.GC_PR_BGD, np.uint8); h, w = g.shape; s = cv2.resize(m, (int(w*.95), h-14)); k = np.zeros((h, w), np.float32); ox = (w-s.shape[1])//2; k[8:8+s.shape[0], ox:ox+s.shape[1]] = s
    g[cv2.erode(k, np.ones((29, 29))) > .5] = cv2.GC_FGD; g[(k > .5) & (g != cv2.GC_FGD)] = cv2.GC_PR_FGD; g[cv2.dilate(k, np.ones((25, 25))) < .5] = cv2.GC_BGD
    cv2.grabCut((c*255).astype(np.uint8), g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); a = ((g == 1) | (g == 3)).astype(np.uint8)
    return c, cv2.morphologyEx(cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((21, 21))), cv2.MORPH_OPEN, np.ones((15, 15)))
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(4) as ex: B = list(ex.map(bottle, range(7)))
# All seven bottles are the same shape, so one shared outline (majority vote) leaves out the ice beside them.
w = min(a.shape[1] for _, a in B); v = np.mean([a[:, :w] for _, a in B], 0); v = (v > .5).astype(np.uint8); n, ids, st, _ = cv2.connectedComponentsWithStats(v); v = (ids == 1+np.argmax(st[1:, 4])).astype(np.float32)
h = len(v); xs = np.where(v[int(.80*h)] > 0)[0]; l, r = xs.min()-1, xs.max()+1; c0, hw = (l+r)/2, (r-l)/2   # the floor shows beside the foot: keep to the bottle's width there and round its corners
for y in range(int(.80*h), h):
    q = np.clip((y/h-.935)/.065, 0, 1); e = hw*(1-.17*q**2.2); v[y] *= np.abs(np.arange(w)-c0) <= e
v = cv2.GaussianBlur(cv2.erode(v, np.ones((3, 3))), (0, 0), 1.6); B = [(c[:, :w].copy(), v) for c, _ in B]
# An ice cube covers Orange's right foot: use its left foot, mirrored.
o = B[0][0]; yy, xx = np.mgrid[0:h, 0:w]; f = cv2.warpAffine(o, np.float32([[-1, 0, 2*c0], [0, 1, 0]]), (w, h)); t = (np.clip((yy/h-.84)/.03, 0, 1)*np.clip(((xx-c0)/hw-.50)/.15, 0, 1))[..., None].astype(np.float32); o[:] = o*(1-t) + f*t
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
base = np.dstack([.20+0*X, .165+0*X, .13+0*X])*(1.15-.55*(Y % 950)/950)[..., None]*(1-.35*np.abs(X/W-.5)*2)[..., None]          # cool lit back wall
def put(i, cx, foot, hgt, dim):
    c, a = B[i]; s = hgt/c.shape[0]; w = int(c.shape[1]*s); c, a = cv2.resize(c, (w, hgt), interpolation=cv2.INTER_AREA), cv2.resize(a, (w, hgt))
    x, y = int(cx-w/2), int(foot-hgt); X0, X1 = max(0, x), min(W, x+w); a = a[:, X0-x:X1-x, None]; c = c[:, X0-x:X1-x]; r = base[y:y+hgt, X0:X1]
    sh = cv2.GaussianBlur(cv2.resize(B[i][1], (w, hgt)), (0, 0), 22)[:, X0-x:X1-x, None]; r *= 1-.5*sh; r[:] = r*(1-a) + np.clip(c*dim*np.array([1.06, 1.0, .97]), 0, 1)*a
rows = [([3, 0, 6, 1, 4, 2, 5], [0, 4, 2, 5, 3, 1]), ([2, 5, 0, 4, 3, 6, 1], [3, 1, 6, 0, 2, 4])]
for r, (front, back) in enumerate(rows):
    f = 905 + r*950
    for n, i in enumerate(back): put(i, 150+n*300, f-34, 770, .42)
    for n, i in enumerate(front): put(i, n*300, f, 850, 1.12)
    y = f-6; base[y:y+44] = base[y:y+44]*.25 + np.array([.62, .56, .50])*np.linspace(1, .35, 44)[:, None, None]*.75; base[y:y+4] = [1, .97, .92]; t = base[y+44:y+70]; t *= np.linspace(.35, 1, 26)[:len(t), None, None]
led = np.exp(-(Y/46)**1.2)[..., None]; base = np.clip(base*(1+.35*np.exp(-Y/500))[..., None] + led*np.array([1., .97, .9])*.9, 0, 1)
clear = base
# --- cold fogged glass: blur, haze, and droplets that act as tiny lenses ---
fog = cv2.GaussianBlur(clear, (0, 0), 26); hz = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 90); hz = (hz-hz.min())/(hz.max()-hz.min())
k = (.50+.16*hz)[..., None]; fog = fog*(1-k*.75) + np.array([.70, .655, .60])*k*.80
fine = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.3); fog += (fine/np.abs(fine).max()*.055)[..., None]
sm = cv2.GaussianBlur(clear, (0, 0), 5)
def drop(x, y, r, tall=1.):
    R = int(r*tall*1.2)+3; x0, x1, y0, y1 = max(0, x-R), min(W, x+R), max(0, y-R), min(H, y+R)
    if x1-x0 < 4 or y1-y0 < 4: return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32); u, v = (xx-x)/r, (yy-y)/(r*tall); d = np.sqrt(u*u+v*v); a = np.clip((1-d)*r*.6, 0, 1)[..., None]
    lens = sm[np.clip((y-v*r*3.2).astype(int), 0, H-1), np.clip((x-u*r*3.2).astype(int), 0, W-1)]                        # upside-down view through the drop
    c = lens*(.75+.35*np.clip(v, -1, 1))[..., None] + .10; c += np.exp(-((u+.35)**2+(v+.42)**2)*16)[..., None]*.95; c *= (1-.45*np.clip(d-.72, 0, 1)*2.5)[..., None]
    fog[y0:y1, x0:x1] = fog[y0:y1, x0:x1]*(1-a) + c*a
for _ in range(5200): drop(int(rng.integers(0, W)), int(rng.integers(0, H)), 1.6+rng.exponential(1.9))
for _ in range(210): drop(int(rng.integers(0, W)), int(rng.integers(0, H)), rng.uniform(8, 17), rng.uniform(1, 1.35))
for _ in range(11):                                                      # runs trickling down
    x, y, l = int(rng.integers(80, W-80)), int(rng.integers(0, 1000)), int(rng.integers(250, 800)); w = rng.uniform(5, 9)
    for q in range(l):
        X1 = int(x + 7*np.sin(q/70)); yy = y+q; s = slice(max(0, X1-int(w)), X1+int(w)); 
        if yy < H: fog[yy, s] = fog[yy, s]*.35 + sm[yy, s]*.65
    drop(int(x+7*np.sin(l/70)), min(H-5, y+l), w*1.7, 1.4)
from PIL import Image
for n, a in (('fridge', clear), ('fridge-fog', fog)): Image.fromarray((np.clip(a, 0, 1)[..., ::-1]*255).astype(np.uint8)).save(f'public/scenes/{n}.webp', quality=80, method=5)
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], (np.clip(cv2.resize(np.hstack([clear, fog]), None, fx=.42, fy=.42, interpolation=cv2.INTER_AREA), 0, 1)*255).astype(np.uint8))
