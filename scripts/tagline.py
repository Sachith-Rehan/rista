"""Hand-drawn Sinhala lettering for the tagline: each stroke is a path painted with a dry bristle brush.
Writes public/tagline.webp and src/site/strokes.json (the same strokes, used to paint it on while scrolling)."""
import json, math, sys
import cv2, numpy as np
W, H = 3760, 1000; OY = 90
# (letter, x shift, points) in writing order, following the lettering on the Rista poster
S = [
 ('ර', 0, [(398,118),(335,240),(250,332),(165,432),(103,515),(108,583),(170,608),(250,570),(322,492),(350,412),(318,352),(258,338)]),
 ('ස', 25, [(398,462),(455,398),(522,336),(566,346),(538,412),(470,492),(392,580)]),
 ('ස', 25, [(425,560),(472,560),(504,598),(548,580),(562,490)]),
 ('ස', 25, [(562,495),(568,572),(612,604),(660,578),(670,520),(632,450),(592,388),(622,350),(690,344)]),
 ('ම', 30, [(862,330),(926,278),(1000,262),(1074,284),(1122,350),(1128,432),(1092,514),(1024,580),(952,610),(880,580),(860,512),(908,438),(972,376),(1032,350),(1050,390),(1010,454),(948,528)]),
 ('ත', 45, [(1186,446),(1250,386),(1320,336),(1354,350),(1322,408),(1240,484),(1146,568)]),
 ('ත', 45, [(1176,556),(1244,578),(1312,610),(1364,584),(1380,500),(1374,408),(1404,350),(1448,348),(1464,404),(1456,506),(1446,622)]),
 ('ක', 60, [(1534,446),(1600,386),(1666,336),(1702,350),(1668,408),(1590,484),(1494,568)]),
 ('ක', 60, [(1524,558),(1580,568),(1606,606),(1634,590),(1636,522)]),
 ('ක', 60, [(1636,526),(1646,592),(1692,608),(1728,564),(1740,464),(1722,396),(1750,350),(1794,350),(1812,420),(1804,512),(1796,622)]),
 ('ෙ', 70, [(2040,548),(2064,480),(2110,412),(2146,404),(2150,452),(2120,532),(2074,600),(2018,604),(1966,552),(1972,468),(2030,382),(2102,330),(2176,334),(2230,390),(2240,464),(2216,540),(2180,618)]),
 ('ග', 85, [(2402,338),(2334,388),(2280,462),(2268,534),(2300,594),(2358,610),(2418,582),(2426,530),(2374,474),(2422,420),(2482,362),(2530,350),(2558,402),(2554,506),(2542,622)]),
 ('ා', 100, [(2596,344),(2648,388),(2676,462),(2654,540),(2592,616)]),
 ('ඩ', 145, [(2700,456),(2756,388),(2830,334),(2862,352),(2838,414),(2770,494),(2696,578)]),
 ('ඩ', 145, [(2724,562),(2768,564),(2794,606),(2838,590),(2850,506)]),
 ('ඩ', 145, [(2690,296),(2760,264),(2850,264),(2926,308),(2970,390),(2968,482),(2938,562),(2886,608),(2848,582),(2850,508)]),
 ('ක්', 165, [(3048,446),(3110,386),(3172,336),(3208,350),(3176,408),(3100,484),(3004,568)]),
 ('ක්', 165, [(3034,558),(3078,568),(3108,606),(3142,590),(3144,524)]),
 ('ක්', 165, [(3144,528),(3154,592),(3200,608),(3234,564),(3246,464),(3230,396),(3256,350),(3298,350),(3320,410),(3314,510),(3306,622)]),
 ('ක්', 165, [(3300,356),(3296,250),(3300,150),(3322,60)]),
 ('swash', 0, [(3440,700),(3000,752),(2300,792),(1600,794),(1000,772),(560,728)]),
]
def spline(P, step=3):
    P = np.array(P, float); P = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); out = []
    for a, b, c, d in zip(P[:-3], P[1:-2], P[2:-1], P[3:]):
        n = max(2, int(np.linalg.norm(c-b)/step)); t = np.linspace(0, 1, n, endpoint=False)[:, None]
        k = [0]; 
        for u, v in ((a, b), (b, c), (c, d)): k.append(k[-1] + max(1e-3, np.linalg.norm(v-u))**.5)   # centripetal: no loops or kinks
        T = k[1] + t*(k[2]-k[1]); A1 = (k[1]-T)/(k[1]-k[0])*a+(T-k[0])/(k[1]-k[0])*b; A2 = (k[2]-T)/(k[2]-k[1])*b+(T-k[1])/(k[2]-k[1])*c; A3 = (k[3]-T)/(k[3]-k[2])*c+(T-k[2])/(k[3]-k[2])*d
        B1 = (k[2]-T)/(k[2]-k[0])*A1+(T-k[0])/(k[2]-k[0])*A2; B2 = (k[3]-T)/(k[3]-k[1])*A2+(T-k[1])/(k[3]-k[1])*A3; out.append((k[2]-T)/(k[2]-k[1])*B1+(T-k[1])/(k[2]-k[1])*B2)
    return np.vstack(out + [P[-2:-1]])
GAP = {'ම': 40, 'ත': 40, 'ක': 40, 'ෙ': 90, 'ග': 90, 'ා': 90, 'ඩ': 90, 'ක්': 90}      # extra air between the three words
rng = np.random.default_rng(11); ink = np.zeros((H, W), np.float32); clean = np.zeros((H, W), np.uint8); paths = []
def noise(h, w, sy, sx): n = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy, borderType=cv2.BORDER_REFLECT); n -= n.min(); n /= n.max(); return (np.argsort(np.argsort(n.ravel())).reshape(n.shape)/n.size).astype(np.float32)
step = lambda a, b, x: np.clip((x-a)/(b-a), 0, 1)**2*(3-2*np.clip((x-a)/(b-a), 0, 1))
for name, dx, P in S:
    dx += GAP.get(name, 0); C = spline([(x+dx, y+OY) for x, y in P], .7); q0 = C[[0, -1]].copy(); C = cv2.GaussianBlur(C, (1, 41), 0, borderType=cv2.BORDER_REFLECT); C += np.linspace(1, 0, len(C))[:, None]**40*(q0[0]-C[0]) + np.linspace(0, 1, len(C))[:, None]**40*(q0[1]-C[-1]); n = len(C); d = np.gradient(cv2.GaussianBlur(C, (1, 31), 0), axis=0); ang = np.arctan2(d[:, 1], d[:, 0]); L = np.linspace(0, 1, n); big = name == 'swash'
    if big: w = 62*np.sin(np.pi*np.clip(L*.9+.07, 0, 1))**.7*(1-.35*L)
    else:
        w = 21 + 40*np.abs(np.sin(ang + math.radians(42)))**1.3         # broad brush held at 42 degrees: thin going up, full coming down
        w = cv2.GaussianBlur(w.reshape(-1, 1), (1, 61), 0).ravel()*np.interp(L, [0, .05, .9, 1], [.72, 1, .94, .56])
    short = n < 420
    if short: w *= .82
    s_ = np.arange(n)*.7; cap = lambda q, r: np.sqrt(np.clip(1-(1-np.clip(q/np.maximum(r, 1), 0, 1))**2, 0, 1)); w = w*np.maximum(.12, cap(s_, w*.42))*np.maximum(.12, cap(s_[::-1], w*.55))   # rounded touch-down and lift-off
    T = 110; hair = noise(T, n, 1.1, 180)*.7 + noise(T, n, 4, 340)*.3; hair = np.argsort(np.argsort(hair.ravel())).reshape(hair.shape)/hair.size
    dry = np.interp(L, [0, .05, .45, .8, 1], [.24, .02, .05, .26, .62] if not big else [.12, .05, .30, .58, .86])*(1 if n > 420 else .5)
    u = np.linspace(-1, 1, T)[:, None]; al = step(dry-.10, dry+.10, hair)*step(1.0, .86, np.abs(u) + .10*(noise(T, n, 3, 22)-.5))
    N = np.stack([-np.sin(ang), np.cos(ang)], 1); ends = (noise(T, 1, .9, 1)[:, 0]-.5)*np.array([[1]])                                # ragged bristle ends
    for k in range(T):
        lag = int(ends[0, k]*(26 if not big else 120)); X = C + N*(u[k]*w/2)[:, None]; q = al[k].copy()
        if lag > 0: q[n-lag:] = 0
        x, y = np.round(X[:, 0]).astype(int), np.round(X[:, 1]).astype(int); ok = (x > 0) & (x < W-1) & (y > 0) & (y < H-1); np.maximum.at(ink, (y[ok], x[ok]), q[ok].astype(np.float32))
    for (x, y), r in zip(C[::3], w[::3]/2): cv2.circle(clean, (int(x), int(y)), int(max(1, r)), 255, -1)
    paths.append({'d': 'M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in C[::26]) + f'L{C[-1][0]:.0f} {C[-1][1]:.0f}', 'len': round(n*.7)})
def flick(x, y, a, n, reach):                                             # fine specks thrown off the bristles
    for _ in range(n):
        t = a + rng.normal(0, .22); q = reach*rng.power(.8); r = min(5.5, rng.exponential(1.7)+.8); cv2.ellipse(ink, (int((x+math.cos(t)*q)*8), int((y+math.sin(t)*q)*8)), (int(r*13), int(r*8)), math.degrees(t), 0, 360, float(rng.uniform(.6, 1)), -1, cv2.LINE_AA, 3)
flick(402, 200, -1.05, 26, 120); flick(3585, 140, -1.1, 26, 110); flick(600, 822, 3.2, 34, 330); 
ink = cv2.GaussianBlur(cv2.dilate(ink, np.ones((2, 2))), (0, 0), .85); a = np.clip(ink*1.12, 0, 1)
t = np.linspace(0, 1, W)[None, :, None]; hexc = lambda s: np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255.
c = (1-t)*hexc('#ff7a1c') + t*hexc('#ffc046'); load = cv2.GaussianBlur(ink, (0, 0), 7)[..., None]
gy = cv2.Sobel(cv2.GaussianBlur(ink, (0, 0), 1.6), cv2.CV_32F, 0, 1, ksize=3)[..., None]                       # light catching the ridges of thick paint
c = c*(.70+.36*load) + gy*.10 + (noise(H, W, 30, 60)[..., None]-.5)*.10
out = np.dstack([np.clip(c, 0, 1)*255, a*255]).astype(np.uint8)
from PIL import Image
im = Image.fromarray(out, 'RGBA').resize((2256, 600), Image.LANCZOS); im.save('public/tagline.webp', quality=86, method=5)
json.dump({'w': W, 'h': H, 'strokes': paths}, open('src/site/strokes.json', 'w'))
if len(sys.argv) > 1:
    p = sys.argv[1]; bg = Image.new('RGB', im.size, (11, 10, 12)); bg.paste(im, (0, 0), im); bg.save(p+'/tag.png')
    ref = cv2.imread(p+'/poster.png'); k = np.full((1000, W, 3), 255, np.uint8); k[OY:OY+800, :3700] = ref; cv2.imwrite(p+'/cmp.png', cv2.resize(np.vstack([k[150:760], 255-cv2.merge([clean]*3)[150:960]]), None, fx=.42, fy=.42))
