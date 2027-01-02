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
H, W, BH, BY = 2400, 1350, .48, .635; src = cv2.imread(f'{S}/orange.jpg')
def cut(im, line):                                                      # a hand-traced outline, smoothed
    a = np.zeros(im.shape[:2], np.float32); cv2.fillPoly(a, [np.array(line, np.int32)], 1.); a = np.clip((cv2.GaussianBlur(a, (0, 0), 3)-.5)*3+.3, 0, 1); return cv2.GaussianBlur(a, (0, 0), .8)
# every flavour was shot from the same spot, so the right-hand oranges can be swapped for Prite's lime and mint
pr = cv2.imread(f'{S}/prite.jpg'); hv = cv2.cvtColor(pr, cv2.COLOR_BGR2HSV); g = np.full(pr.shape[:2], cv2.GC_BGD, np.uint8); z = np.s_[970:1365, 1500:2130]; leaf = (hv[z][..., 1] > 110) & (hv[z][..., 2] > 75) & (hv[z][..., 0] > 20) & (hv[z][..., 0] < 75)
g[z] = np.where(leaf | (hv[z][..., 2] > 120), cv2.GC_PR_FGD, cv2.GC_PR_BGD); g[z][leaf & (hv[z][..., 2] > 130)] = cv2.GC_FGD; cv2.grabCut(pr, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
lime = ((g == 1) | (g == 3)).astype(np.uint8); lime = cv2.morphologyEx(lime, cv2.MORPH_CLOSE, np.ones((11, 11))); n_, lab, st, _ = cv2.connectedComponentsWithStats(lime); lime = cv2.GaussianBlur(np.isin(lab, [q for q in range(1, n_) if st[q, 4] > 500]).astype(np.float32), (0, 0), 1.3)
wall = src.astype(np.float32).copy(); wall[940:1242] = cv2.GaussianBlur(src[930:950].astype(np.float32).mean(0, keepdims=True), (0, 0), 30)*np.linspace(1, .8, 302)[:, None, None]
grey = pr.astype(np.float32); grey = grey*.45 + grey.mean(2, keepdims=True)*np.array([.5, .55, .62])*.9; hz = np.clip((np.arange(src.shape[0])-1196)/36, 0, 1)[:, None, None]; plate = wall*(1-hz) + grey*hz; plate = plate*(1-lime[..., None]) + pr*lime[..., None]
side = (np.clip((np.arange(src.shape[1])[None]-np.interp(np.arange(src.shape[0]), (1215, 1265), (1462, 1500))[:, None])/np.interp(np.arange(src.shape[0]), (1215, 1265), (30, 60))[:, None], 0, 1)*np.clip((np.arange(src.shape[0])-945)/40, 0, 1)[:, None])[..., None]; bt = np.clip((cv2.GaussianBlur(cv2.resize(m, src.shape[1::-1], interpolation=cv2.INTER_CUBIC), (0, 0), 1.6)-.55)/.4, 0, 1)[..., None]*(np.arange(src.shape[0]) < 1262)[:, None, None]; side = side*(1-bt); src = np.clip(src*(1-side) + plate*side, 0, 255).astype(np.uint8)
sc = src.astype(np.float32); k = BH/.8774*H/sc.shape[0]; fit = lambda v: cv2.resize(v, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); sc = fit(sc); h, w = sc.shape[:2]
top = round(BY*H-.5034*h); x0 = (w-W)//2; c = sc[:, x0:x0+W]; up = cv2.GaussianBlur(c[:40].mean(0, keepdims=True).repeat(60, 0), (0, 0), 40)[:1]
out = np.zeros((H, W, 3), np.float32); out[:top] = up*np.linspace(.35, 1, top)[:, None, None]; r = H-top-h; f = np.clip(np.arange(h)/(h*.07), 0, 1)[:, None, None]; out[top:top+h] = c*f + up*(1-f)
if r > 0: out[-r:] = np.concatenate([c[-75:][::-1], c[-75:]]*(r//150+1))[:r]*np.linspace(1, .2, r)[:, None, None]
out += np.random.default_rng(1).normal(0, 1.3, out.shape[:2])[..., None]; rgb = np.clip(out, 0, 255).astype(np.uint8)
# in front of the other bottles: Orange itself, its splash and the fruit
hs = cv2.cvtColor(src, cv2.COLOR_BGR2HSV); g = np.full(src.shape[:2], cv2.GC_BGD, np.uint8); b = cv2.resize(m, src.shape[1::-1], interpolation=cv2.INTER_CUBIC); z = np.s_[960:1370, 730:2130]
g[z] = np.where(hs[z][..., 2] > 150, cv2.GC_PR_FGD, cv2.GC_PR_BGD); g[z][hs[z][..., 2] > 215] = cv2.GC_FGD; g[1340:] = cv2.GC_BGD; cv2.grabCut(src, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK)
a = ((g == 1) | (g == 3)).astype(np.uint8); a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((9, 9))); n, lab, st, _ = cv2.connectedComponentsWithStats(a); a = np.isin(lab, [q for q in range(1, n) if st[q, 4] > 60]).astype(np.float32)
a = a*(1-side[..., 0]) + lime*side[..., 0]; a = np.maximum(cv2.GaussianBlur(a, (0, 0), 1.3), np.clip((cv2.GaussianBlur(b, (0, 0), 1.6)-.55)/.4, 0, 1)); a[1290:] *= np.maximum(np.clip((1345-np.arange(1290, src.shape[0]))/50, 0, 1)[:, None], side[1290:, :, 0])
A = np.zeros((H, W), np.float32); A[top:top+h] = fit(a)[:, x0:x0+W]
# the group: middle from the centre (x), foot (y) and height, as shares of the picture height; back row first
pic = out.copy()
for n, x, y, bh, back in (('rgb', -.177, .61, .3, 1), ('soda', .177, .61, .3, 1), ('cream-soda', -.09, .615, .32, 1), ('risto', .09, .615, .32, 1), ('water', 0, .6, .335, 1), ('cola', -.136, .836, .362, 0), ('prite', .136, .836, .362, 0)):
    b = Image.fromarray(water, 'RGBA') if n == 'water' else Image.open(f'{P}/cut-{n}.webp'); q = round(bh*H); b = np.array(b.resize((round(b.width*q/b.height), q), 1)).astype(np.float32); al = b[..., 3:]/255; c3 = b[..., 2::-1]
    if back: al = al*np.clip((.92-np.arange(q)/q)/.3, 0, 1)[:, None, None]; c3 = c3*.8
    X0, Y0 = round(W/2+x*H-b.shape[1]/2), round(y*H)-q; u, v = max(0, -X0), min(b.shape[1], W-X0); S_ = np.s_[Y0:Y0+q, X0+u:X0+v]; pic[S_] = pic[S_]*(1-al[:, u:v]) + c3[:, u:v]*al[:, u:v]
pic = pic*(1-A[..., None]) + out*A[..., None]
# the other flavours' ingredients along the front: photo, outline there, then its new middle and foot (in Orange-scene pixels) and size
GINGER = [(1606, 1332), (1613, 1325), (1628, 1314), (1648, 1302), (1664, 1295), (1668, 1288), (1684, 1280), (1711, 1274), (1730, 1272), (1740, 1264), (1758, 1258), (1780, 1258), (1794, 1264), (1808, 1278), (1831, 1302), (1842, 1320), (1844, 1332), (1838, 1342), (1831, 1356), (1821, 1355), (1800, 1365), (1779, 1373), (1754, 1370), (1735, 1362), (1723, 1370), (1695, 1384), (1674, 1386), (1649, 1384), (1628, 1379), (1614, 1368), (1607, 1355)]
FLOWER = [(1737, 1165), (1755, 1181), (1767, 1202), (1771, 1230), (1771, 1250), (1786, 1242), (1810, 1237), (1835, 1238), (1851, 1245), (1860, 1255), (1849, 1272), (1835, 1292), (1814, 1309), (1783, 1321), (1803, 1325), (1821, 1337), (1828, 1360), (1830, 1391), (1823, 1398), (1793, 1397), (1762, 1389), (1741, 1379), (1728, 1361), (1713, 1367), (1699, 1364), (1674, 1379), (1650, 1388), (1615, 1388), (1591, 1383), (1590, 1363), (1599, 1340), (1611, 1325), (1632, 1315), (1653, 1314), (1674, 1318), (1653, 1304), (1625, 1290), (1606, 1269), (1597, 1244), (1596, 1225), (1615, 1220), (1639, 1220), (1664, 1225), (1681, 1237), (1693, 1251), (1692, 1227), (1697, 1202), (1713, 1181)]
ICE = [(1600, 1266), (1639, 1259), (1666, 1262), (1701, 1273), (1729, 1284), (1736, 1297), (1740, 1332), (1738, 1371), (1733, 1395), (1715, 1400), (1673, 1400), (1632, 1401), (1604, 1392), (1579, 1378), (1569, 1364), (1568, 1339), (1576, 1311), (1586, 1283)]
RED, GREEN, GOLD = [(1645, 1300), (1660, 1303), (1676, 1309), (1687, 1323), (1694, 1345), (1699, 1377), (1694, 1389), (1674, 1394), (1646, 1396), (1618, 1394), (1601, 1385), (1596, 1375), (1599, 1356), (1603, 1331), (1610, 1314), (1625, 1304)], [(983, 1331), (1000, 1326), (1025, 1325), (1047, 1326), (1058, 1332), (1065, 1347), (1071, 1366), (1074, 1380), (1067, 1391), (1049, 1398), (1018, 1401), (986, 1398), (967, 1389), (960, 1378), (964, 1365), (971, 1342)], [(1433, 1344), (1458, 1340), (1482, 1340), (1503, 1344), (1513, 1352), (1520, 1370), (1527, 1392), (1522, 1406), (1503, 1414), (1472, 1418), (1440, 1415), (1417, 1406), (1411, 1394), (1415, 1373), (1421, 1352)]
for n, line, cx, cy, z_ in (('rgb', GINGER, 850, 1420, .95), ('cream-soda', FLOWER, 1085, 1462, .78), ('cola', ICE, 1640, 1446, .9), ('risto', RED, 1795, 1440, .92), ('risto', GREEN, 1893, 1418, .92), ('risto', GOLD, 1480, 1470, .88)):
    im = cv2.imread(f'{S}/{n}.jpg'); al = cut(im, line); q = np.array(line); (x0_, y0_), (x1_, y1_) = q.min(0)-4, q.max(0)+4; kk = k*z_; al = cv2.resize(al[y0_:y1_, x0_:x1_], None, fx=kk, fy=kk, interpolation=cv2.INTER_AREA); c3 = cv2.resize(im[y0_:y1_, x0_:x1_], None, fx=kk, fy=kk, interpolation=cv2.INTER_AREA).astype(np.float32)
    hh, ww = al.shape; X = round((cx*k-x0)-ww/2); Y = round(top+cy*k)-hh; sh = np.zeros((H, W), np.float32); cv2.ellipse(sh, (X+ww//2, Y+hh-4), (int(ww*.5), int(hh*.13)), 0, 0, 360, .8, -1); pic *= 1-cv2.GaussianBlur(sh, (0, 0), 7)[..., None]
    fl = al[::-1]*np.linspace(.3, 0, hh)[:, None]; e = np.s_[Y+hh-5:Y+2*hh-5, X:X+ww]; pic[e] = pic[e]*(1-fl[..., None]) + cv2.GaussianBlur(c3[::-1], (0, 0), 3)*fl[..., None]
    e = np.s_[Y:Y+hh, X:X+ww]; pic[e] = pic[e]*(1-al[..., None]) + c3*al[..., None]
Image.fromarray(np.clip(pic, 0, 255).astype(np.uint8)[..., ::-1]).save(f'{P}/phone.webp', quality=86, method=5); print('TALL x %.4f y %.4f h %.4f' % ((.5*w-.0004*w-x0)/W, BY, BH))
