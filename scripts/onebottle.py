"""Guide pictures in which every soft drink stands in the same bottle as its own scene. Gemini then re-shoots them as real photos."""
import cv2, numpy as np
S = 'assets/scenes/'; R = 'assets/refs/'; CX, CY, BH = .4996, .5033, .840; SC = {n: cv2.imread(S+n+'.jpg') for n in ('orange', 'cola', 'cream-soda', 'prite', 'risto', 'rgb', 'soda')}; SH, SW = SC['orange'].shape[:2]
k0 = cv2.resize(cv2.imread('public/scenes/mask.png')[..., 2], (SW//2, SH//2)); sm = cv2.resize(SC['orange'], (SW//2, SH//2), interpolation=cv2.INTER_AREA); E = lambda n: np.ones((n, n), np.uint8); g = np.full(k0.shape, cv2.GC_BGD, np.uint8)
g[cv2.dilate(k0, E(15)) > 127] = cv2.GC_PR_BGD; g[k0 > 127] = cv2.GC_PR_FGD; g[cv2.erode(k0, E(17)) > 127] = cv2.GC_FGD; cv2.grabCut(sm, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
a = (((g == 1) | (g == 3))*255).astype(np.uint8); a = cv2.morphologyEx(cv2.morphologyEx(a, cv2.MORPH_CLOSE, E(21)), cv2.MORPH_OPEN, E(15)); SM = cv2.resize(cv2.GaussianBlur(cv2.erode(a, E(3)), (0, 0), 1.1), (SW, SH))   # every scene shares this outline
def put(f, n, cx, top, h, lo=.79, hi=.875):
    H, W = f.shape[:2]; k = h*H/(BH*SH); M = np.float32([[k, 0, cx*W-k*CX*SW], [0, k, top*H-k*(CY-BH/2)*SH]]); w = cv2.warpAffine(SC[n], M, (W, H), flags=cv2.INTER_AREA).astype(np.float32); m = cv2.warpAffine(SM, M, (W, H), flags=cv2.INTER_AREA)/255.
    yy = ((np.arange(H)/H-top)/h)[:, None]; t = np.clip((yy-lo)/(hi-lo), 0, 1); A = (m*(1-t*t*(3-2*t)))[..., None]; f[:] = f*(1-A)+w*A
W6, T2 = 6.72*1.01, 2.126*1.01
JOBS = {'family-final': [('rgb', .2055, .273, .082*W6), ('soda', .756, .272, .082*W6), ('cream-soda', .2905, .257, .0905*W6), ('risto', .6715, .257, .0885*W6), ('cola', .383, .2445, .095*W6), ('prite', .5815, .244, .0945*W6), ('orange', .4814, .2223, .7122)],
 'family-tall-final': [('rgb', .2475, .3415, .155*T2), ('cola', .415, .3395, .156*T2), ('soda', .585, .3395, .159*T2), ('cream-soda', .2385, .527, .158*T2), ('prite', .5875, .527, .164*T2), ('risto', .762, .527, .160*T2), ('orange', .4093, .527, .3510)],
 'lineup': [(n, x, .117, .800) for n, x in zip(('orange', 'cola', 'cream-soda', 'prite', 'risto', 'rgb', 'soda'), (.1203, .2475, .3737, .5002, .6268, .7522, .8795))]}
for j, L in JOBS.items():
    f = cv2.imread(S+j+'.jpg').astype(np.float32)
    for b in L: put(f, *b)
    o = np.clip(f, 0, 255).astype(np.uint8); s = 2048/max(o.shape[:2]); cv2.imwrite(R+'one-'+j.replace('-final', '')+'.jpg', cv2.resize(o, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 92])
