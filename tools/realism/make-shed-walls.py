"""Flattens Harry's own photos of the shed into wall textures for the model.
  python3 make-shed-walls.py <east half of north wall> <west half of north wall> <west gable photo> 
Each wall is a plane, so four points on it give a homography; the unknown length comes from the camera's focal length
(the two homography axes must have equal scale)."""
import os, sys
import cv2
import numpy as np
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'models', 'realism')
BASE = 1.43  # wall height to the ground, in units of the boarded height
PX = 700     # texture pixels per boarded height


def at(line, x):
    (x0, y0), (x1, y1) = line
    return (x, y0 + (y1 - y0) * (x - x0) / (x1 - x0))


def solve(img, top, bot, xl, xr, f):
    """Homography from wall units (boarded height = 1, y down) to pixels, and the length between xl and xr."""
    h, w = img.shape[:2]
    K = np.array([[f, 0, w / 2], [0, f, h / 2], [0, 0, 1.]])
    q = np.float32([at(top, xl), at(top, xr), at(bot, xr), at(bot, xl)])
    H1 = cv2.getPerspectiveTransform(np.float32([[0, 0], [1, 0], [1, 1], [0, 1]]), q)
    r = np.linalg.inv(K) @ H1
    L = np.linalg.norm(r[:, 0]) / np.linalg.norm(r[:, 1])
    return cv2.getPerspectiveTransform(np.float32([[0, 0], [L, 0], [L, 1], [0, 1]]), q), L


def flat(img, H, u0, u1, v0=0, v1=BASE, px=PX):
    S = np.array([[1 / px, 0, u0], [0, 1 / px, v0], [0, 0, 1.]])
    return cv2.warpPerspective(img, H @ S, (int((u1 - u0) * px), int((v1 - v0) * px)), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP if False else cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)


if __name__ == '__main__':
    a, b, g = (cv2.imread(p) for p in sys.argv[1:4])
    f = 4080 * 24 / 34.6
    Ha, La = solve(a, ((1300, 715), (4000, 562)), ((1300, 1223), (4000, 1297)), 1300, 4050, f)
    Hb, Lb = solve(b, ((0, 660), (2960, 928)), ((0, 1380), (2960, 1352)), 10, 2960, f)
    A, B = flat(a, Ha, 0, La), flat(b, Hb, 0, Lb)
    print('lengths', La, Lb)
    # line the two halves up on the graffiti
    s = cv2.SIFT_create(6000)
    (ka, da), (kb, db) = s.detectAndCompute(A[:PX], None), s.detectAndCompute(B[:PX], None)
    m = [p for p, q in cv2.BFMatcher().knnMatch(da, db, k=2) if p.distance < .75 * q.distance]
    M, inl = cv2.estimateAffine2D(np.float32([kb[p.trainIdx].pt for p in m]), np.float32([ka[p.queryIdx].pt for p in m]), ransacReprojThreshold=8)
    print('matches', len(m), int(inl.sum()), M)
    W = int(M[0, 0] * B.shape[1] + M[0, 2])
    M[1] = [0, 1, 0]; M[0, 1] = 0
    Bw = cv2.warpAffine(B, M, (W, A.shape[0]))
    x0 = int(M[0, 2]) + 30
    x1 = A.shape[1] - 30
    o = Bw.astype('float32')
    ov = slice(x0, x1)
    gain = A[:PX, ov].astype('float32').mean((0, 1)) / o[:PX, ov].mean((0, 1))
    gain = np.sqrt(gain)
    k = np.clip((np.arange(W) - (x0 + x1) / 2 + 60) / 120, 0, 1)[None, :, None]
    Aw = np.zeros_like(o); Aw[:, :A.shape[1]] = A
    pano = np.clip(Aw / gain * (1 - k) + o * gain * k, 0, 255)
    print('length / boarded height', W / PX)
    # north wall: 2048 px wide
    cv2.imwrite(OUT + '/shed-north.webp', cv2.resize(pano.astype('uint8'), (3072, 512), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82])
    # gable
    c = lambda x, y: (240 + x / 2, 780 + y / 2)
    q = np.float32([c(1140, 172), c(1603, 228), c(1600, 495), c(1172, 552)])
    Hg = cv2.getPerspectiveTransform(np.float32([[0, 0], [3, 0], [3, 1], [0, 1]]), q)
    G = flat(g, Hg, 0, 3, -.32, BASE, 340)
    cv2.imwrite(OUT + '/shed-west.webp', cv2.resize(G, (1024, 600), interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_WEBP_QUALITY, 85])
