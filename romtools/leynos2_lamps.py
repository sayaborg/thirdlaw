"""レイノス2：地図の絵の中で、色だけが決まった拍子で替わる所（点滅する灯り）を取り出す（実）。
  python3 romtools/leynos2_lamps.py -> assets/original/bg/leynos2/<地図の絵の名前>_lamp.png と assets/original/romdata/leynos2/lamps.json
地図の絵（leynos2_maps.py の jobs と同じ状態）を描く色の番号のうち、その状態から進めた 640 f の間に、色の記憶（CRAM）の値が 3 回以上替わる物を「灯り」とする（1・2 回の物は、場所を移った時の色の入れかえ）。
_lamp.png：地図と同じ大きさで、点の値が灯りの番号（1 から。0 は灯りでない）。lamps.json：絵の名前 → 灯りごとの [[赤, 緑, 青], 続く f] の 1 周り。拍子の始まりは、任務の始めからではなく測った所【仮】"""
import sys, os, json, glob, gzip
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE]
from multiprocessing import Pool
import numpy as np
from PIL import Image
from saturn_emu import Sat
from leynos2_vdp1 import rgb
from leynos2_vdp2 import fullmap
AS = os.path.join(HERE, '..', 'assets', 'original'); N = 640
load = lambda n: gzip.open(glob.glob(os.path.join(AS, 'romdata/states/leynos2/**/%s.st.gz' % n), recursive=True)[0]).read()
# 地図の絵 → [絵のこの横 px から, 状態]（leynos2_maps.py の VIEWS・ZONES と同じ。任務 6 の要塞だけは、中へ入ったあとの状態：灯りの色 605 は、入口（横 6471〜7600 のどこか）を過ぎるまで替わらない）
JOBS = {'map_m%d' % m: [[0, 'l2_run_m%d_3000' % m]] for m in range(1, 8)}
JOBS.update({'map_m6': [[0, 'l2_begin_m6'], [2048, 'l2_m6_upper'], [15360, 'l2_m6_lastroom']], 'map_m2_z1': [[0, 'l2_m2_base']], 'map_m5_z1': [[0, 'l2_boss_m5_go']]})
def cycle(q):   # 値の並び → 1 周りの [値, 続く f]。始めと終わりの切れた 1 つずつは捨てる
    at = [f for f in range(1, len(q)) if q[f] != q[f - 1]]; runs = [(int(q[a]), b - a) for a, b in zip(at, at[1:])]
    if len(runs) < 3: return None
    v = [p for p, _ in runs]; n = next((n for n in range(1, len(v)) if v[n:] == v[:-n]), len(v)); return [(v[k], max(d for _, d in runs[k::n])) for k in range(n)]   # 続く f は回ごとに短くなることがある（任務 5。128 が 104 など）ので、一番長い回
def watch(st):   # 状態 → { 色の番号: 1 周り }
    e = Sat(); e.run(2); e.load(load(st)); e.run(4); S = []
    for f in range(N):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); e.step([]); s = e.save(); i = s.find(b'\x04CRAM') + 9; S.append(np.frombuffer(s[i:i + 0x1000], '<u2').copy())   # 自機の耐久を満たんに保つ
    S = np.array(S); return {c: cycle(S[:, c]) for c in np.flatnonzero((S != S[0]).any(0)).tolist()}
def masks(make, cram, st, out):
    """物の絵の灯り（検証 492.4）。make(色の表) → { 絵の名前: 絵 }、st：色の替わり方を見る状態 l2_…_m<任務>…。色を 1 つ替えて作り直し、替わった点をその灯りの所とする。
    フォルダ out に <名前>_lamp.png（点の値が灯りの番号）を、lamps.json に 名前 → { m 任務, cyc 灯りごとの [[[赤, 緑, 青], 続く f]…] } を書く（ほかの道具が書いた名前は残す）。"""
    p = os.path.join(out, 'lamps.json'); L = json.load(open(p)) if os.path.exists(p) else {}; base = {k: np.array(v) for k, v in make(cram).items()}; M = {k: (np.zeros(v.shape[:2], np.uint8), []) for k, v in base.items()}
    for c, q in watch(st).items():
        if not q: continue
        cr = cram.copy(); cr[c] ^= 0x7FFF
        for k, v in make(cr).items():
            d = (np.array(v) != base[k]).any(-1); m, r = M[k]
            if d.any(): r.append([[[int(x) for x in rgb(p)], f] for p, f in q]); m[d] = len(r); print(k, '色 %X' % c, '点', int(d.sum()))
    for k, (m, r) in M.items():
        L.pop(k, None)
        if r: L[k] = {'m': int(st.split('_m')[1][0]), 'cyc': r}; Image.fromarray(m).save(os.path.join(out, k + '_lamp.png'), optimize=True)
    json.dump(L, open(p, 'w'), separators=(',', ':'))
def main():
    sts = [st for q in JOBS.values() for _, st in q]; out = {}
    with Pool(4) as pool: seen = dict(zip(sts, pool.map(watch, sts, 1)))
    for name, views in JOBS.items():
        im = None; L = []
        for x, st in views:
            idx = fullmap(load(st), 1, 0x38, index=True)[:, x:]; lamp = np.zeros(idx.shape, np.uint8)
            for c, q in seen[st].items():
                n = int((idx == c).sum())
                if not q or not n: continue
                L.append([[[int(v) for v in rgb(p)], f] for p, f in q]); lamp[idx == c] = len(L); print(name, st, '色 %X' % c, '点', n, '1 周り', sum(f for _, f in q), 'f：', *(f for _, f in q))
            if im is None: im = lamp
            else: im[:, x:] = lamp
        if L: out[name] = L; Image.fromarray(im).save(os.path.join(AS, 'bg/leynos2', name + '_lamp.png'), optimize=True)
    json.dump(out, open(os.path.join(AS, 'romdata/leynos2/lamps.json'), 'w'), separators=(',', ':'))
if __name__ == '__main__': main()
