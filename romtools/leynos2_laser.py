"""レイノス2：レーザー（L-10000・L-20000・L-90000・L-90000X）と、撃つ物を出さない行（盾・SCREEN など）を測る（解析 49）。
  python3 romtools/leynos2_laser.py        # 結果は assets/original/romdata/leynos2/weapon_laser.json（原作の実測）
レーザーは物体の表に弾を出さないので、枠の残り（＋08 の語。leynos2_weapon_fire.py と同じ枠 2 番）の増え減りと、
撃つ・撃たないの画面の差（光の線の長さ）で測る。"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
import leynos2_weapon_fire as W
e = W.e
OUT = os.path.join(W.ROOT, 'assets/original/romdata/leynos2/weapon_laser.json')
def laser(k, hold=240, rest=240):
    W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); e.run(10)
    tr = []; diff = None
    ref = None
    for f in range(hold + rest):
        if f == 0:
            W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); e.run(10)
        e.step(['B'] if f < hold else [])
        tr.append(W.slot(2)[4])
    # 光の線：押して 40 フレーム目の画面と、押さない同じフレームの画面の差
    W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); e.run(10); e.run(40); a = e.frame.astype(int)
    W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); e.run(10); e.run(40, ['B']); b = e.frame.astype(int)
    d = (np.abs(a - b).sum(2) > 60); ys, xs = np.nonzero(d[60:, :])   # 上の 60 行は計器なので除く
    beam = {'x0': int(xs.min()), 'x1': int(xs.max()), 'y0': int(ys.min()) + 60, 'y1': int(ys.max()) + 60} if len(xs) else None
    ch = [i for i in range(1, len(tr)) if tr[i] != tr[i - 1]]
    down = [tr[i] - tr[i - 1] for i in ch if i < hold]; up = [tr[i] - tr[i - 1] for i in ch if i >= hold]
    return {'name': W.N[str(k)], 'start': tr[0], 'first_drop_frame': ch[0] if ch else None, 'drain_per_f': sorted(set(down)), 'last_during_hold': tr[hold - 1],
            'refill_per_f': sorted(set(up)), 'refill_frames_after_release': [i - hold for i in ch if i >= hold][:3], 'end': tr[-1], 'trace_every10': tr[::10], 'beam_px': beam}
def quiet(k, s, btn):
    """撃つ物を出さない行：枠 s に入れてボタンを押し続け、枠の数と物体の表に何か出るかを見る。"""
    W.load('l2_m1_play.st'); e.run(2); W.setslot(s, k); e.run(10); a0 = W.slot(s)[4]
    shots, tracks, ammo = W.fire(k, 'hold', frames=300, s=s, btn=btn)
    return {'name': W.N.get(str(k), '?'), 'slot': s, 'button': btn, 'count_first': ammo[0], 'count_last': ammo[-1], 'objects': len(shots), 'procs': sorted({p for x in shots for p in x[2]})}
if __name__ == '__main__':
    out = {'laser': {}, 'quiet': {}}
    for k in (51, 52, 53, 54):
        out['laser'][str(k)] = laser(k); print(k, {a: b for a, b in out['laser'][str(k)].items() if a != 'trace_every10'}, flush=True)
    for k in (5, 6, 7, 62, 63, 73):
        for s, btn in ((3, 'R'), (2, 'B')):
            out['quiet']['%d_%s' % (k, btn)] = r = quiet(k, s, btn); print(k, r, flush=True)
    json.dump(out, open(OUT, 'w'), indent=1, ensure_ascii=False)
