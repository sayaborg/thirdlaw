"""レイノス2：撃って測った結果（weapon_fire.json・weapon_laser.json）と表の行から、武器ごとの一覧（Markdown）を出す（解析 49 の 2 章）。
  python3 romtools/leynos2_weapon_table.py
数え方
  - 連射：押し続けて 3 発以上出れば「押し続け」、出なければ「押すたび」。
  - 間：押し続けなら押し続けの間の最頻値。押すたびなら 2 フレームおき・4 フレームおきの押し方の最頻値の小さいほう（押す間がそれより長いと、そちらに合う）。
  - 込め直し：間の 1.5 倍より長い間の最頻値。弾倉：込め直しの間にはさまれた発数（最頻値）。予備の弾倉：枠の ＋12（はじめの値）。
  - 弾の数：1 回に出た物体の数の最頻値（散弾の粒など）。
  - 弾の速さ：最初の 1 回の弾の、はじめの 1 フレームの動き（px/f）と、追えたうちの最も速い値。命：出たときの ＋09（f）。
  - 近／中の境（px）：表の境のフレーム数 × はじめの速さ（速さが変わる弾は書かない）。"""
import os, json, struct
from collections import Counter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'assets/original/romdata/leynos2/')
F = json.load(open(D + 'weapon_fire.json')); R = json.load(open(D + 'weapon_rows.json')); LZ = json.load(open(D + 'weapon_laser.json'))
def mode(xs): return Counter(xs).most_common(1)[0][0] if xs else None
def row(k):
    bb = b''.join(struct.pack('>H', v) for v in R[k]); return bb
def summary(k):
    m = F[k]['modes']; h = m['hold']; t2 = m['(2, 1)']; t4 = m['(4, 2)']
    auto = h['shots'] >= 3
    if auto: iv = mode([g for g in h['gaps'] if g < 3 * mode(h['gaps'])]) if h['gaps'] else None
    else:
        c = [mode(x['gaps']) for x in (t2, t4) if x['gaps']]; iv = min(c) if c else None
    src = h if auto else t4
    big = [g for g in src['gaps'] if iv and g > 1.5 * iv]
    rl = mode(big)
    runs = []; n = 1
    for g in src['gaps']:
        if iv and g > 1.5 * iv: runs.append(n); n = 1
        else: n += 1
    mag = mode(runs[:-1] or runs) if big else None
    per = mode([p for p in src['per_shot'] if p]) or 0
    fs = [x for x in src['first_shot'] if 'speed0' in x]
    sp0 = sorted(x['speed0'] for x in fs); spm = max((x['speed_max'] for x in fs), default=None)
    life = mode([x['life0'] for x in src['first_shot']])
    degs = [x['deg0'] for x in fs]
    bb = row(k)
    return {'auto': auto, 'iv': iv, 'reload': rl, 'mag': mag, 'reserve': R[k][9], 'count': R[k][4], 'per': per, 'sp0': sp0[len(sp0) // 2] if sp0 else None,
            'spmax': spm, 'life': life, 'deg': (min(degs), max(degs)) if len(degs) > 1 else None, 'near': bb[44], 'mid': bb[45], 'shots': h['shots'], 'objs': src['objects']}
if __name__ == '__main__':
    print('| 番号 | 名前 | 撃ち方 | 間（f） | 1 回の弾 | 弾倉 | 込め直し（f） | 弾数・予備 | 弾の速さ はじめ／最大（px/f） | 命（f） | 近／中の境（px） | 向きのばらつき（度） |')
    print('|---|---|---|---|---|---|---|---|---|---|---|---|')
    for k in sorted(F, key=int):
        s = summary(k); nm = F[k]['name']
        if k in LZ['laser']:
            z = LZ['laser'][k]
            print('| %s | %s | レーザー（押し続け） | ため %d f | 光の線 | — | — | %d（1 f に %s） | 画面の端まで（%d px 以上） | — | — | — |' % (k, nm, z['first_drop_frame'], z['start'], -z['drain_per_f'][0], z['beam_px']['x1'] - z['beam_px']['x0']))
            continue
        if s['shots'] == 0 and s['objs'] == 0 and not s['iv']:
            print('| %s | %s | 弾を出さない | — | — | — | — | %d | — | — | — | — |' % (k, nm, s['count'])); continue
        sp = '—' if s['sp0'] is None else ('%.2f' % s['sp0'] + ('' if s['spmax'] is None or abs(s['spmax'] - s['sp0']) < 0.05 else '／%.2f' % s['spmax']))
        nb = '%d／%d' % (round(s['near'] * s['sp0']), round(s['mid'] * s['sp0'])) if s['sp0'] and s['spmax'] and abs(s['spmax'] - s['sp0']) < 0.05 and s['near'] < 255 else '—'
        print('| %s | %s | %s | %s | %s | %s | %s | %d・%d | %s | %s | %s | %s |' % (k, nm, '押し続け' if s['auto'] else '押すたび', s['iv'], s['per'], s['mag'] or '—', s['reload'] or '—',
              s['count'], s['reserve'], sp, s['life'], nb, '—' if not s['deg'] else '%.0f〜%.0f' % s['deg']))
