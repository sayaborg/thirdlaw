# レイノス：地図の書きかえのあとの絵（bg/leynos_s*_open.png・lymap の *.png）を、実機でその出来事を起こした画面と画素で比べる（検証 409 章）
#  6a は番人を倒す、7a は栓の物を壊す、4b・6b は書きかえの処理（$4682・$4008）を空いた枠に置いて呼ばせる
# 使い方：python3 -W ignore romtools/scratch/verify/lypatchpic.py 面 [画面の置き場] [6a の滝を見る時だけ 1]
import sys, json; sys.path[:0] = ['romtools']
from leynos_watch import emu, mem, w16, sb, SLOTS, D
import numpy as np
from PIL import Image
nm = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp'; J = json.load(open('assets/original/romdata/leynos/map_open.json'))['pic']
ST = {'6a': 'st_auto6_EADA', '7a': 'st_stage7_play', '4b': 'st_auto4_EAB2', '6b': 'st_scene6b', '7b': 'st_scene7b'}[nm]; e = emu(); e.load(open(D + ST + '.bin', 'rb').read())
byte = lambda a, v: e.data.memory.assign(0xFF0000 + a, '|u1', v & 255); put = lambda a, v: e.data.memory.assign(0xFF0000 + a, '>u2', v & 0xFFFF)
keys = sorted((k for k in J if k.split('_')[0] == nm), key=lambda k: int(k.split('_')[1]) if '_' in k else 0)
P = {k: (np.array(Image.open('assets/original/bg/leynos_s%s_open.png' % k).convert('RGBA')).astype(int), J[k]['at']) for k in keys}
L = json.load(open('assets/original/bg/lymap/pos.json')); ANIM = [k for k in L if k.startswith(nm + '_')]   # 絵だけが毎フレーム入れかわる所
for k in ANIM: P[k] = (np.array(Image.open('assets/original/bg/lymap/%s.png' % k).convert('RGBA')).astype(int), L[k]['at'])
keys += ANIM
GO4 = len(sys.argv) > 3   # 6a で右の限りをゆるめ、番人を倒さずに滝まで歩く
goal = {'6a': 3060 if GO4 else 2832, '7a': 1390, '4b': 2330, '6b': 4100, '7b': 1 << 20}[nm]; done = None; top = last = 0
TOP = {}
def shot(tag, t=0):
    m = mem(e); cx, cy = w16(m, 0xF096), w16(m, 0xF098); s = np.array(e.em.get_screen()).astype(int)[:, :, :3]; im = Image.fromarray(s.astype(np.uint8))
    if tag: im.save('%s/%s_%s.png' % (OUT, nm, tag)); print(tag, '画面', cx, cy, s.shape)
    for k in keys:
        a, at = P[k]; best = []
        for dy in range(-3, 4):
            for dx in range(-3, 4):
                x0, y0 = at[0] - cx + dx, at[1] - cy + dy; xs, ys = max(0, -x0), max(0, -y0); xe, ye = min(a.shape[1], s.shape[1] - x0), min(a.shape[0], 172 - y0)   # 縦 172 より下は計器の絵
                if xe - xs < 8 or ye - ys < 16: continue
                q = a[ys:ye, xs:xe]; o = q[:, :, 3] > 0
                if o.sum() > 60: best.append((round(float((np.abs(q[:, :, :3] - s[y0 + ys:y0 + ye, x0 + xs:x0 + xe]).max(2) < 40)[o].mean()), 3), dx, dy, int(o.sum())))
        if best: best.sort(reverse=True); 
        if best and not tag and (k not in TOP or (best[0][3] >= 0.9 * TOP[k][0][3] and best[0][0] > TOP[k][0][0])): TOP[k] = (best[0], t, cx, cy); im.save('%s/%s_best.png' % (OUT, k))
for f in range(12000):
    byte(0xB044, 16); m = mem(e); x = w16(m, 0xF096) + w16(m, 0xB03C)
    if x > top: top, last = x, f
    if ANIM and done is None and x > goal - 150 or nm == '7b' and f > 300: shot(None, f)
    if nm == '7b':   # 無重力の面：艦の左 224 px より外（噴射が出る所）へ飛ぶ
        e.step(['RIGHT' if w16(m, 0xF096) < 270 else 'LEFT', 'DOWN' if w16(m, 0xF098) < 340 else 'UP'])
        if f == 1200: break
        continue
    st = f - last
    if done is None:
        fr = [a for a in SLOTS if w16(m, a) & 0xFFFF == 0x68DC] if nm == '7a' else [a for a in SLOTS if 0x6680 <= w16(m, a) & 0xFFFF < 0x6796] if nm == '6a' else []
        if f % 600 == 0: print('f', f, '自機', x, w16(m, 0xF098) + w16(m, 0xB038), flush=True)
        if x >= goal:
            shot('a'); done = f
            if nm in ('6a', '7a'):
                for a in fr: byte(a + 0x14, -1); print('壊す', '%X' % a, w16(m, a + 0xC))
            else:   # 空いた枠の処理の番地に、書きかえの処理を置く
                q = [a for a in SLOTS if w16(m, a) == 0][-1]; put(q, 0x4682 if nm == '4b' else 0x4008); print('枠', '%X' % q)
    elif f - done <= 700 and w16(m, 0xF096) > 0:
        if f - done == 2 and nm == '4b' : put(q, 0)
        if (f - done) % 4 == 0: shot(None, f - done)
    else: break
    k = (['RIGHT'] + (['B'] if st > 20 and st % 110 < 90 else [])) if done is None else ['RIGHT'] if nm == '6a' and f - done > 230 else []
    if done is None and st > 700 and st % 700 < 200: k = ['LEFT'] + (['B'] if st % 100 < 80 else [])
    if f % 30 < 3 and w16(m, 0xDA1A): k = k + ['A']
    e.step(k)
else: print('届かない', top)
for k in keys: print(k, P[k][1], 'いちばん合う（割合, 横のずれ, 縦のずれ, 点の数）・事のあとの f・画面', TOP.get(k))
