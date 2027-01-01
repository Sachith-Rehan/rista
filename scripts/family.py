"""Web files for the opening family photo, plus the bottle masks that let the headline stand behind the bottles."""
import cv2, numpy as np, sys
from PIL import Image
S, P = 'assets/scenes', 'public/scenes'; prev = []
for n, box, big in (('family', (.14, .205, .90, .93), 2688), ('family-tall', (.13, .33, .88, .875), 1512)):
    im = Image.open(f'{S}/{n}-final.jpg').convert('RGB'); print(n, im.size); im.save(f'{P}/{n}.webp', quality=82, method=5)
    if n == 'family': im.resize((1600, round(im.height*1600/im.width)), 1).save(f'{P}/{n}-m.webp', quality=78, method=5)
    if n == 'family-tall': continue                                     # on phones the headline sits clear above the bottles
    c = cv2.imread(f'{S}/{n}-final.jpg'); c = cv2.resize(c, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); h, w = c.shape[:2]; x0, y0, x1, y1 = [int(v*q) for v, q in zip(box, (w, h, w, h))]
    hsv = cv2.cvtColor(c, cv2.COLOR_BGR2HSV); m = np.full((h, w), cv2.GC_BGD, np.uint8); r = m[y0:y1, x0:x1]; r[:] = cv2.GC_PR_BGD; s = hsv[y0:y1, x0:x1]; r[(s[..., 1] > 120) & (s[..., 2] > 70)] = cv2.GC_PR_FGD; r[(s[..., 1] > 165) & (s[..., 2] > 120)] = cv2.GC_FGD
    yb = y0+int((y1-y0)*.27); xa, xb = x0+int((x1-x0)*.06), x1-int((x1-x0)*.06); m[yb:y1-20, xa:xb] = cv2.GC_FGD                      # below the shoulders it is all bottles
    cv2.grabCut(c, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK); a = ((m == 1) | (m == 3)).astype(np.uint8)
    a = cv2.morphologyEx(cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((13, 13))), cv2.MORPH_OPEN, np.ones((9, 9))); k, lab, st, _ = cv2.connectedComponentsWithStats(a); a = (lab == 1+np.argmax(st[1:, 4])).astype(np.uint8)*255
    a = cv2.GaussianBlur(a, (0, 0), 1.2); Image.fromarray(np.dstack([a*0, a*0, a*0, a]), 'RGBA').save(f'{P}/{n}-mask.webp', quality=60, alpha_quality=70)
    q = a[..., None]/255.; prev.append(cv2.resize((c*q + (1-q)*np.array([200, 60, 200])).astype(np.uint8), (int(w*620/h), 620)))
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], np.hstack(prev))
