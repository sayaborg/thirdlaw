"""レイノス2：レーザー（L-10000・L-20000・L-90000・L-90000X）と、撃つ物を出さない行（盾・SCREEN など）を測る（解析 49）。
  python3 romtools/leynos2_laser.py --pics  # 光の線の絵（assets/original/sprites/shots/l2la*.png。L-90000X は L-90000 と同じ）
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
def pics(k, name, n0=41, n1=15):
    """光の線の絵（試作 425）：線は 1 色の四角（VDP1 の命令 4、色 $21xx）なので、押してからの f ごとの太さと色を絵にする。太さは同じ色が続く 5 f の間のいちばん太い値（照準が傾くと丸めで 1 px 細くなる）、色は画面の線の真ん中（画面は、四角の並びを読んだ f の 2 f あとに出る）。
    コマは横 5・縦 9 px：左の 4 列は銃口より後ろ（レイノス2 の線は角ばった端なので空）、最後の 1 列が線の切り口（描く側が伸ばす。ヴァルケンの LASER と同じ形）。始めの n0 f と、そのあと繰り返す n1 f。"""
    from leynos2_vdp1 import parse, cmds
    from PIL import Image
    W.load('l2_m1_play.st'); e.run(2); W.setslot(2, k); e.run(10); R = []; I = []
    long = lambda t: t['cmd'] == 4 and t['colr'] & 0xFF00 == 0x2100 and t['xy'] and max(p[0] for p in t['xy']) - min(p[0] for p in t['xy']) > 60
    for f in range(116):
        e.step(['B']); im = np.array(e.frame)[:, :, 2::-1]; q = [t for t in cmds(parse(e.save())[0]) if long(t)]
        I.append(im)
        if not q: R.append(None); continue
        ys = [p[1] for p in q[0]['xy']]; R.append((q[0]['colr'], max(ys) - min(ys) + 1, min(ys), max(ys)))
    C = {}   # 色の番号 → 画面の色：線の上下のずれ（画面の始まる行）は、線の色が横に続く行を探して決める
    for f, r in enumerate(R[:-2]):
        if r and r[0] not in C:
            im = I[f + 2]; rows = [y for y in range(r[2], min(r[3] + 16, len(im))) if (im[y, 200:300] == im[y, 250]).all()]
            if rows: C[r[0]] = tuple(int(v) for v in im[rows[len(rows) // 2], 250])
    out = []
    for f, r in enumerate(R):
        g = Image.new('RGBA', (5, 9)); out.append(g)
        if not r: continue
        a = b = f
        while a and R[a - 1] and R[a - 1][0] == r[0]: a -= 1
        while b + 1 < len(R) and R[b + 1] and R[b + 1][0] == r[0]: b += 1
        h = max(R[i][1] for i in range(a, b + 1))
        for y in range(h): g.putpixel((4, (9 - h) // 2 + y), (*C[r[0]], 255))
    m = len(out) - n1 - (len(out) - n1 - n0) % n1
    for part, fr in (('in', out[:n0]), ('loop', out[m:m + n1])):
        s = Image.new('RGBA', (5 * len(fr), 9)); [s.paste(g, (5 * i, 0)) for i, g in enumerate(fr)]; s.save(os.path.join(W.ROOT, 'assets/original/sprites/shots/%s_%s.png' % (name, part)))
    print(name, {('%X' % c): '%02x%02x%02x' % v for c, v in C.items()}, [r and r[1] for r in R[:60]])
def quiet(k, s, btn):
    """撃つ物を出さない行：枠 s に入れてボタンを押し続け、枠の数と物体の表に何か出るかを見る。"""
    W.load('l2_m1_play.st'); e.run(2); W.setslot(s, k); e.run(10); a0 = W.slot(s)[4]
    shots, tracks, ammo = W.fire(k, 'hold', frames=300, s=s, btn=btn)
    return {'name': W.N.get(str(k), '?'), 'slot': s, 'button': btn, 'count_first': ammo[0], 'count_last': ammo[-1], 'objects': len(shots), 'procs': sorted({p for x in shots for p in x[2]})}
if __name__ == '__main__':
    if '--pics' in sys.argv: [pics(k, 'l2la%02d' % n) for k, n in ((51, 10), (52, 20), (53, 90))]; sys.exit()
    out = {'laser': {}, 'quiet': {}}
    for k in (51, 52, 53, 54):
        out['laser'][str(k)] = laser(k); print(k, {a: b for a, b in out['laser'][str(k)].items() if a != 'trace_every10'}, flush=True)
    for k in (5, 6, 7, 62, 63, 73):
        for s, btn in ((3, 'R'), (2, 'B')):
            out['quiet']['%d_%s' % (k, btn)] = r = quiet(k, s, btn); print(k, r, flush=True)
    json.dump(out, open(OUT, 'w'), indent=1, ensure_ascii=False)
