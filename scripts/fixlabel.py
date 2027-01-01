"""Gemini draws the small Sinhala line on the water label slightly wrong in the group photos.
This sets it again, using the correct lettering from the underwater photo."""
import cv2, numpy as np, sys
S = 'assets/scenes/'; w = cv2.imread(S+'water.jpg'); H, W = w.shape[:2]; t = w[int(.4865*H):int(.5105*H), int(.4515*W):int(.5490*W)][..., 2].astype(np.float32); text = np.clip((t-58)/120, 0, 1); ys, xs = np.where(text > .5); text = text[ys.min():ys.max()+1, xs.min():xs.max()+1]; view = []
for n, (x0, x1, y0, y1) in (('family', (.8032, .8643, .5300, .5428)), ('family-tall', (.7010, .8190, .4868, .4940))):
    f = cv2.imread(S+n+'-v3.jpg'); H, W = f.shape[:2]; X0, X1, Y0, Y1 = int(x0*W), int(x1*W), int(y0*H), int(y1*H); p = 7; b = (slice(Y0-p, Y1+p), slice(X0-p, X1+p)); z = f[b].copy()
    # Letters that run in from above belong to "Bottled Drinking Water": leave them alone.
    on = (z[..., 2] > 48).astype(np.uint8); _, ids = cv2.connectedComponents(on); keep = np.isin(ids, [i for i in np.unique(ids[:3]) if i])
    old = cv2.dilate((on.astype(bool) & ~keep).astype(np.uint8), np.ones((5, 5))); old[cv2.dilate(keep.astype(np.uint8), np.ones((3, 3))) > 0] = 0
    fill = cv2.GaussianBlur(cv2.inpaint(z, old*255, 5, cv2.INPAINT_TELEA), (0, 0), .8); z = np.where(old[..., None] > 0, fill, z).astype(np.float32)
    th = int((X1-X0)*text.shape[0]/text.shape[1]); a = np.zeros(z.shape[:2], np.float32); y = p+((Y1-Y0)-th)//2; a[y:y+th, p:p+X1-X0] = cv2.resize(text, (X1-X0, th), interpolation=cv2.INTER_AREA); f[b] = (z*(1-a[..., None])+np.array([232, 224, 217])*a[..., None]).astype(np.uint8)
    cv2.imwrite(S+n+'-final.jpg', f, [cv2.IMWRITE_JPEG_QUALITY, 95]); c = f[Y0-int(.075*W):Y1+int(.03*W), X0-int(.012*W):X1+int(.012*W)]; view.append(cv2.resize(c, (900, int(900*c.shape[0]/c.shape[1]))))
h = min(v.shape[0] for v in view)
if len(sys.argv) > 1: cv2.imwrite(sys.argv[1], cv2.hconcat([v[-h:] for v in view]))
