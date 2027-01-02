"""Phone opening: one tall photo of the whole family (phone.webp), built from the flavour scenes, plus a small cut-out per bottle for the flavour picker.
Prints the numbers for TALL at the top of src/site/Hero.jsx."""
import cv2, numpy as np
from PIL import Image
S, P = 'assets/scenes', 'public/scenes'
def save(rgb, a, name, h=760):
    ys, xs = np.flatnonzero(a.max(1) > .5), np.flatnonzero(a.max(0) > .5); y0, y1, x0, x1 = ys[0]-2, ys[-1]+3, xs[0]-2, xs[-1]+3
    im = Image.fromarray(np.dstack([rgb[..., ::-1], (a*255).astype(np.uint8)])[y0:y1, x0:x1], 'RGBA'); im = im.resize((round(im.width*h/im.height), h), 1); im.save(f'{P}/cut-{name}.webp', quality=84, alpha_quality=90, method=5); print(name, im.size)
def foot(a, lo=.86, end=.957):                                            # the splash hides the feet: round the base off by hand
    ys = np.flatnonzero(a.max(1) > .5); y0, n = ys[0], ys[-1]-ys[0]; r = np.flatnonzero(a[y0+int(n*.80)] > .5); c, hw = (r[0]+r[-1])/2, (r[-1]-r[0])/2; X = np.arange(a.shape[1])
    for y in range(y0+int(n*lo), a.shape[0]):
        q = (y-y0-n*lo)/(n*(end-lo)); a[y] = np.clip(hw*(1-.2*q**4)-np.abs(X-c)+.5, 0, 1)*np.clip((1-q)*n*(end-lo)/2, 0, 1)*(np.abs(X-c) < hw*(1-max(0, (q-.9)/.1)*.12)) if q < 1 else 0
    return a
m = cv2.imread(f'{P}/mask.png')[..., 2].astype(np.float32)/255
for n in ('orange', 'cola', 'cream-soda', 'prite', 'risto', 'rgb', 'soda'):
    im = cv2.imread(f'{S}/{n}.jpg'); a = cv2.resize(m, im.shape[1::-1], interpolation=cv2.INTER_CUBIC); a = np.clip((cv2.GaussianBlur(a, (0, 0), 1.6)-.55)/.4, 0, 1); save(im, foot(a), n)
im = cv2.imread(f'{S}/water.jpg'); a = cv2.resize(cv2.imread(f'{P}/mask-water.png')[..., 2].astype(np.float32)/255, im.shape[1::-1], interpolation=cv2.INTER_CUBIC); save(im, np.clip((cv2.GaussianBlur(a, (0, 0), 1.6)-.55)/.4, 0, 1), 'water')
# the same water in studio light, for the back row. Limes hide its feet in the photo, so it fades out before them (other bottles stand there).
im = cv2.imread(f'{S}/family-final.jpg')[430:1330, 2085:2405]; O = np.array([(8, 50), (14, 57), (72, 57), (80, 47), (110, 46), (125, 56), (150, 74), (180, 90), (220, 101), (250, 104), (900, 104)], float); X = np.arange(320); a = np.zeros(im.shape[:2], np.float32)
for y in range(8, 900): a[y] = np.clip(np.interp(y, O[:, 0], O[:, 1])-np.abs(X-np.interp(y, (8, 250), (150, 161)))+.5, 0, 1)*np.clip((640-y)/90, 0, 1)
water = np.dstack([im[..., ::-1], cv2.GaussianBlur(a, (0, 0), .8)*255])[6:891, 45:275].astype(np.uint8)
# backdrop: the Orange scene, smaller, with more dark air above it for the headline
H, W, BH, BY = 2400, 1350, .48, .635; src = cv2.imread(f'{S}/orange.jpg'); sc = src.astype(np.float32); k = BH/.8774*H/sc.shape[0]; fit = lambda v: cv2.resize(v, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); sc = fit(sc); h, w = sc.shape[:2]
top = round(BY*H-.5034*h); x0 = (w-W)//2; c = sc[:, x0:x0+W]; up = cv2.GaussianBlur(c[:40].mean(0, keepdims=True).repeat(60, 0), (0, 0), 40)[:1]
out = np.zeros((H, W, 3), np.float32); out[:top] = up*np.linspace(.35, 1, top)[:, None, None]; r = H-top-h; f = np.clip(np.arange(h)/(h*.07), 0, 1)[:, None, None]; out[top:top+h] = c*f + up*(1-f)
if r > 0: out[-r:] = np.concatenate([c[-75:][::-1], c[-75:]]*(r//150+1))[:r]*np.linspace(1, .2, r)[:, None, None]
out += np.random.default_rng(1).normal(0, 1.3, out.shape[:2])[..., None]; rgb = np.clip(out, 0, 255).astype(np.uint8)
# in front of the other bottles: Orange itself, its splash and the fruit
hs = cv2.cvtColor(src, cv2.COLOR_BGR2HSV); g = np.full(src.shape[:2], cv2.GC_BGD, np.uint8); b = cv2.resize(m, src.shape[1::-1], interpolation=cv2.INTER_CUBIC); z = np.s_[960:1370, 730:2130]
g[z] = np.where(hs[z][..., 2] > 150, cv2.GC_PR_FGD, cv2.GC_PR_BGD); g[z][hs[z][..., 2] > 215] = cv2.GC_FGD; g[1340:] = cv2.GC_BGD; cv2.grabCut(src, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
a = ((g == 1) | (g == 3)).astype(np.uint8); a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((9, 9))); n, lab, st, _ = cv2.connectedComponentsWithStats(a); a = np.isin(lab, [q for q in range(1, n) if st[q, 4] > 60]).astype(np.float32)
a = np.maximum(cv2.GaussianBlur(a, (0, 0), 1.3), np.clip((cv2.GaussianBlur(b, (0, 0), 1.6)-.55)/.4, 0, 1)); a[1290:] *= np.clip((1345-np.arange(1290, src.shape[0]))/50, 0, 1)[:, None]
A = np.zeros((H, W), np.float32); A[top:top+h] = fit(a)[:, x0:x0+W]
# the group: middle from the centre (x), foot (y) and height, as shares of the picture height; back row first
pic = out.copy()
for n, x, y, bh, back in (('rgb', -.177, .61, .3, 1), ('soda', .177, .61, .3, 1), ('cream-soda', -.09, .615, .32, 1), ('risto', .09, .615, .32, 1), ('water', 0, .6, .335, 1), ('cola', -.136, .836, .362, 0), ('prite', .136, .836, .362, 0)):
    b = Image.fromarray(water, 'RGBA') if n == 'water' else Image.open(f'{P}/cut-{n}.webp'); q = round(bh*H); b = np.array(b.resize((round(b.width*q/b.height), q), 1)).astype(np.float32); al = b[..., 3:]/255; c3 = b[..., 2::-1]
    if back: al = al*np.clip((.92-np.arange(q)/q)/.3, 0, 1)[:, None, None]; c3 = c3*.8
    X0, Y0 = round(W/2+x*H-b.shape[1]/2), round(y*H)-q; u, v = max(0, -X0), min(b.shape[1], W-X0); S_ = np.s_[Y0:Y0+q, X0+u:X0+v]; pic[S_] = pic[S_]*(1-al[:, u:v]) + c3[:, u:v]*al[:, u:v]
pic = pic*(1-A[..., None]) + out*A[..., None]
Image.fromarray(np.clip(pic, 0, 255).astype(np.uint8)[..., ::-1]).save(f'{P}/phone.webp', quality=86, method=5); print('TALL x %.4f y %.4f h %.4f' % ((.5*w-.0004*w-x0)/W, BY, BH))
