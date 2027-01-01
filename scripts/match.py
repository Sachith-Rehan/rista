"""Puts the exact Orange bottle from the Orange scene into both group photos, so the opening zoom lands on the same bottle.
Writes assets/scenes/family*-matched.jpg and prints the numbers for the top of src/site/Hero.jsx."""
import cv2, numpy as np, sys
S = 'assets/scenes/'; sc = cv2.imread(S+'orange.jpg'); SH, SW = sc.shape[:2]; CX, CY, BH = .4996, .5033, .840
k0 = cv2.resize(cv2.imread('public/scenes/mask.png')[..., 2], (SW, SH), interpolation=cv2.INTER_CUBIC)
# exact outline of the scene's bottle
q = .5; sm = cv2.resize(sc, None, fx=q, fy=q, interpolation=cv2.INTER_AREA); ks = cv2.resize(k0, (sm.shape[1], sm.shape[0])); g = np.full(ks.shape, cv2.GC_BGD, np.uint8); E = lambda n: np.ones((n, n), np.uint8)
g[cv2.dilate(ks, E(15)) > 127] = cv2.GC_PR_BGD; g[ks > 127] = cv2.GC_PR_FGD; g[cv2.erode(ks, E(17)) > 127] = cv2.GC_FGD
cv2.grabCut(sm, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK); a = (((g == 1) | (g == 3))*255).astype(np.uint8)
a = cv2.morphologyEx(cv2.morphologyEx(a, cv2.MORPH_CLOSE, E(21)), cv2.MORPH_OPEN, E(15)); SM = cv2.resize(cv2.GaussianBlur(cv2.erode(a, E(3)), (0, 0), 1.1), (SW, SH), interpolation=cv2.INTER_CUBIC)
prev = []
for n, cx, top, grow, hf, lo, hi in (('family', .4815, .2215, 1.055, .676, .80, .87), ('family-tall', .4095, .5265, 1.03, .341, .79, .855)):
    f = cv2.imread(S+n+'.jpg'); H, W = f.shape[:2]; k = hf*grow*H/(BH*SH); y_top = top*H; M = np.float32([[k, 0, cx*W-k*CX*SW], [0, k, y_top-k*(CY-BH/2)*SH]])
    w = cv2.warpAffine(sc, M, (W, H), flags=cv2.INTER_AREA).astype(np.float32); m = cv2.warpAffine(SM, M, (W, H), flags=cv2.INTER_AREA).astype(np.float32)/255; h = k*BH*SH
    yy = ((np.arange(H)-y_top)/h)[:, None]; fade = 1-np.clip((yy-lo)/(hi-lo), 0, 1); fade = fade*fade*(3-2*fade)
    # clear any of the old bottle still peeking out around the new one
    old = np.zeros((H, W), np.uint8); x0, x1 = int(cx*W-.19*h), int(cx*W+.19*h); hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV); o = ((hsv[..., 0] > 2) & (hsv[..., 0] < 19) & (hsv[..., 1] > 150) & (hsv[..., 2] > 110)).astype(np.uint8)*255; old[:, x0:x1] = o[:, x0:x1]
    near = cv2.dilate((m > .5).astype(np.uint8)*255, E(int(.035*h) | 1)); ring = cv2.bitwise_and(cv2.dilate(cv2.bitwise_and(old, near), E(5)), ((m < .6)*255).astype(np.uint8)); ring[(yy[:, 0] > lo) | (yy[:, 0] < -.02)] = 0
    base = cv2.inpaint(f, ring, 5, cv2.INPAINT_TELEA).astype(np.float32)
    # same exposure as its neighbours
    R = (slice(int(y_top+.60*h), int(y_top+.76*h)), slice(int(cx*W-.07*h), int(cx*W+.07*h))); gain = 1+(f[R].reshape(-1, 3).mean(0)/w[R].reshape(-1, 3).mean(0)-1)*.55; liquid = np.clip((yy-.20)/.05, 0, 1)[..., None]; w = np.clip(w*(1+(gain-1)*liquid), 0, 255)
    A = (m*fade)[..., None]; out = base*(1-A)+w*A; cv2.imwrite(S+n+'-matched.jpg', out.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(n, 'x', round(cx, 4), 'y', round((y_top+h/2)/H, 4), 'h', round(h/H, 4), 'gain', gain.round(2), 'ring px', int((ring > 0).sum()))
    c = out[int(y_top-.06*h):int(y_top+1.06*h), int(cx*W-.36*h):int(cx*W+.36*h)]; prev.append(cv2.resize(c, (int(c.shape[1]*1000/c.shape[0]), 1000)))
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], np.hstack(prev).astype(np.uint8))
