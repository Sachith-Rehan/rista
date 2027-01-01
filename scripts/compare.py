"""Finds where the Orange scene's bottle sits in a group photo and how closely it matches. Usage: compare.py photo.jpg x y h [preview.png]"""
import cv2, numpy as np, sys
f, cx, cy, h = sys.argv[1], *map(float, sys.argv[2:5]); sc = cv2.imread('assets/scenes/orange.jpg'); im = cv2.imread(f); H, W = im.shape[:2]; SH, SW = sc.shape[:2]; CX, CY, BH = .4996, .5033, .840
k = h*H/(BH*SH); size = 1000/(h*H)                                   # work with a bottle 1000 px tall
T = np.float32([[size, 0, 300-cx*W*size], [0, size, 560-cy*H*size]]); a = cv2.warpAffine(im, T, (600, 1120), flags=cv2.INTER_AREA); M0 = np.float32([[size*k, 0, 300-size*k*CX*SW], [0, size*k, 560-size*k*CY*SH]]); b = cv2.warpAffine(sc, M0, (600, 1120), flags=cv2.INTER_AREA)
ga, gb = [cv2.GaussianBlur(cv2.cvtColor(v, cv2.COLOR_BGR2GRAY), (0, 0), 2) for v in (a, b)]; mk = np.zeros((1120, 600), np.uint8); mk[90:850, 175:425] = 255
orb = cv2.SIFT_create(4000, contrastThreshold=.02); ka, da = orb.detectAndCompute(ga, mk); kb, db = orb.detectAndCompute(gb, mk); m = [p for p, q in cv2.BFMatcher().knnMatch(db, da, k=2) if p.distance < .78*q.distance]
P = np.float32([kb[i.queryIdx].pt for i in m]); Q = np.float32([ka[i.trainIdx].pt for i in m]); A, inl = cv2.estimateAffinePartial2D(P, Q, ransacReprojThreshold=5); inl = inl.ravel().astype(bool); e = np.linalg.norm(P[inl]@A[:, :2].T+A[:, 2]-Q[inl], axis=1)
s = np.hypot(A[0, 0], A[1, 0]); c = A@np.array([300, 560, 1.]); print(f'matches {len(m)} good {inl.sum()}  scale {s:.4f}  shift {c[0]-300:+.1f},{c[1]-560:+.1f} px  error median {np.median(e):.1f} max {e.max():.1f} (of a 1000 px bottle)')
print(f'-> x {cx+(c[0]-300)/size/W:.4f}  y {cy+(c[1]-560)/size/H:.4f}  h {h*s:.4f}')
if len(sys.argv) > 5: w = cv2.warpAffine(b, A, (600, 1120)); cv2.imwrite(sys.argv[5], np.hstack([a, w, cv2.addWeighted(a, .5, w, .5, 0)]))
