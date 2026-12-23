# ヴァルケン：試作の絵（vx_v…）を実機の画面の全体から探し、「そのまま」か「左右を返した」かと、自機のいる側を数える（検証 395 章）
#  使い方：python3 -W ignore … [go] [絵の名前…]。試作は自機が右にいる時だけ返すので、「自機が左＝そのまま、右＝返す」の物だけが合う
#  絵の px（最大 160 個を見本にし、7 割を超えた所だけ全 px）の色が ±12 以内で合う割合が 0.8 以上を「写っている」とする。自機は 100 f ごとに画面の左右へ置き直す
import sys, struct, json, base64, io, glob, os; sys.path[:0] = ['romtools']
import numpy as np
from PIL import Image
from emu import Emu
from multiprocessing import Pool
GO = __name__ == '__main__' and 'go' in sys.argv   # 右へ進みながら 1000 f 探す
R = 'assets/original/'; SD = R + 'romdata/states/'
T = {'v5suit': (5,), 'v7fly': (7,), 'v7gun': (7,), 'v9boss': (9,), 'v10drift': (10,), 'v10worm': (10,), 'v11boss': (11,), 'v11gun': (11,), 'v12hover': (12, 13), 'v12fly': (12, 13), 'v14ace': (14,), 'v14bit': (14,),
     'v14man0': (14,), 'v14man3': (14,), 'v16big': (16,), 'v16k78': (16,), 'v16mine': (16,), 'v16haz': (16,), 'v16crate': (16,), 'v17part': (17,), 'vboss': (4,), 'varm': (4,), 'v8esc': (8,), 'v8body': (8,)}
def find(S, C, ys, xs, h, w):   # S：画面（int16）。いちばん合う (割合, 横, 縦)
    H, W = S.shape[:2]; n = len(ys); idx = np.linspace(0, n - 1, min(n, 160)).astype(int); acc = np.zeros((H - h + 1, W - w + 1), np.int16)
    for i in idx: acc += (np.abs(S[ys[i]:ys[i] + H - h + 1, xs[i]:xs[i] + W - w + 1] - C[i]).max(2) <= 12)
    j = int(acc.argmax()); y, x = divmod(j, acc.shape[1])
    if acc[y, x] < 0.7 * len(idx): return (acc[y, x] / len(idx), x, y)
    return (float((np.abs(S[y + ys, x + xs] - C).max(1) <= 12).mean()), x, y)
def job(name):
    art = json.load(open(R + 'art.json')); a = Image.open(io.BytesIO(base64.b64decode(art['vx_' + name].split(',')[1]))).convert('RGBA'); Q = []
    for fl in (0, 1):
        b = np.array(a.transpose(Image.FLIP_LEFT_RIGHT) if fl else a); ys, xs = np.nonzero(b[:, :, 3]); Q.append((b[ys, xs, :3].astype(np.int16), ys, xs))
    e = Emu('v'); cnt = {}; best = 0; used = []
    sts = sorted(os.path.basename(f)[:-4] for n in T[name] for pat in ('st_s%d_*', 'st_sc%02d_*', 'st_sc%d_*') for f in glob.glob(SD + pat % n + '.bin')); sts = list(dict.fromkeys(sts))
    for st in sts[:14]:
        try: e.load(open(SD + st + '.bin', 'rb').read())
        except Exception: continue
        for f in range(1000 if GO else 400):
            for q, v in ((0x7E14D4, 250), (0x7E14D5, 1)): e.data.memory.assign(q, '|u1', v)
            if f % 100 == 50 and not (GO and f % 200 < 100): e.data.memory.assign(0x7E14EC, '|u1', 40 if f // 100 % 2 else 210)
            e.step(['RIGHT'] + (['B'] if f % 80 < 45 else []) if GO else [])
            if f % 100 not in (20, 35, 62, 74, 88): continue
            S = np.array(e.em.get_screen())[:, :, :3].astype(np.int16)
            if a.width > S.shape[1] or a.height > S.shape[0]: return name, a.size, 0, {}, []
            r = [find(S, *q, a.height, a.width) for q in Q]; k = int(r[1][0] > r[0][0]); best = max(best, r[k][0])
            if r[k][0] < 0.8 or abs(r[0][0] - r[1][0]) < 0.1: continue
            px = struct.unpack_from('<h', bytes(e.ram()[0x7E0000]), 0x14EC)[0]; side = '自機が右' if px > r[k][1] + a.width / 2 else '自機が左'; cnt[(side, '返し' if k else 'そのまま')] = cnt.get((side, '返し' if k else 'そのまま'), 0) + 1; used.append(st)
    return name, a.size, best, cnt, sorted(set(used))
if __name__ == '__main__':
    L = [x for x in sys.argv[1:] if x != 'go'] or list(T)
    with Pool(4) as p:
        for n, sz, b, c, u in p.imap_unordered(job, L): print(n, sz, 'いちばん合った割合 %.2f' % b, ' '.join('%s・%s %d' % (*k, v) for k, v in sorted(c.items())) or '写らず', u[:5], flush=True)
