# レイノス：試作の絵を実機の画面の全体から探し、「そのまま」か「左右を返した」かと、いちばん近い物（24 px 以内）の向きの欄 ＋6（0 左、1 右）を数える（検証 395 章）
#  使い方：python3 -W ignore romtools/scratch/verify/lyface.py [絵の名前…]。探し方は vartface.py の find と同じ。右へ進む操縦（撃たない）で状態ごとに 1500 f
import sys, json, base64, io; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import numpy as np
from PIL import Image
from multiprocessing import Pool
T = {'lyally': ('st_ship_9800', 'st_ship_10400', 'st_stage2_play'), 'lyallyd': ('st_ship_10400', 'st_stage2_play', 'st_stage3_play'), 'lysuit': ('st_ship_10400', 'st_stage2_play'), 'lyu_flyally': ('st_stage4_play', 'st_stage5_play', 'st_auto5_EACE'), 'lyu_guard': ('st_stage3_play', 'st_auto3_EA56'), 'lyu_guide': ('st_scene4b', 'st_auto4_EAB2'),
     'lyu_two': ('st_stage3_play',), 'lyu_drift': ('st_stage3_play', 'st_scene7b'), 'lyu_fall': ('st_stage4_play',), 'lyu_rock': ('st_stage4_play',), 'lyu_lob': ('st_stage2_play',), 'lyu_zgsuit': ('st_stage3_play',), 'lyu_hop': ('st_scene6b',), 'lyu_wait': ('st_stage5_play',), 'lyu_ace': ('st_auto5_EACE', 'st_stage5_play'), 'lyu_suit2': ('st_auto6_EADA', 'st_stage6_play', 'st_stage5_play'), 'lyu_zgace': ('st_s7_far',), 'lyu_lob2': ('st_auto7_EAFE', 'st_stage7_play'), 'lyu_walk2': ('st_scene6b',), 'lyu_kami': ('st_stage2_play', 'st_s2_landed'), 'lyu_rival': ('st_auto8_EB2A', 'st_auto8_EB3A'), 'lyu_cruiser': ('st_auto8_EB1A', 'st_stage8_play'), 'lyu_float': ('st_stage5_play', 'st_auto5_EACE'), 'lyu_lower': ('st_stage5_play', 'st_auto5_EACE'), 'lyu_mech': ('st_scene6c',), 'lywalk': ('st_ship_9800', 'st_stage7_play'), 'lyfly': ('st_ship_9800', 'st_stage2_play')}
def job(name):
    from vartface import find
    from leynos_watch import watch, bot_right, w16, s16
    a = Image.open(io.BytesIO(base64.b64decode(json.load(open('assets/original/art.json'))[name].split(',')[1]))).convert('RGBA'); Q = []
    for fl in (0, 1): b = np.array(a.transpose(Image.FLIP_LEFT_RIGHT) if fl else a); ys, xs = np.nonzero(b[:, :, 3]); Q.append((b[ys, xs, :3].astype(np.int16), ys, xs))
    C = {}; B = [0]
    def hook(e, m, f):
        if f % 24: return
        S = np.array(e.em.get_screen())[:, :, :3].astype(np.int16); r = [find(S, *q, a.height, a.width) for q in Q]; k = int(r[1][0] > r[0][0]); B[0] = max(B[0], r[k][0])
        if r[k][0] < 0.68 or abs(r[0][0] - r[1][0]) < 0.1: return
        cx, cy = r[k][1] + a.width / 2, r[k][2] + a.height / 2; best = None
        for s in range(0xA950, 0xB710, 0x2C):
            if s == 0xB030 or w16(m, s) == 0: continue
            d = abs(s16(w16(m, s + 0xC)) - cx) + abs(s16(w16(m, s + 8)) - cy)
            if best is None or d < best[0]: best = (d, s)
        if best[0] > 24: return
        s = best[1]; key = '%04X ＋6が%s・絵は%s' % (w16(m, s), '右' if w16(m, s + 6) else '左', '返し' if k else 'そのまま'); C[key] = C.get(key, 0) + 1
    for st in T[name]:
        try: watch(st + '.bin', 1500, bot_right(shoot=False), hook=hook)
        except Exception as x: C['×' + st + str(x)[:40]] = 1
    return name, B[0], C
if __name__ == '__main__':
    with Pool(4) as p:
        for n, b, c in p.imap_unordered(job, sys.argv[1:] or list(T)): print(n, 'いちばん合った割合 %.2f' % b, c or '写らず', flush=True)
