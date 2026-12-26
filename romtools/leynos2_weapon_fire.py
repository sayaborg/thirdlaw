"""レイノス2：自機の武器を 1 つずつ持たせて撃ち、弾の数・速さ・間・弾倉・込め直しを測る（解析 49）。
  python3 romtools/leynos2_weapon_fire.py [番号 ...]   # 省くと表の全行（3〜73）。結果は assets/original/romdata/leynos2/weapon_fire.json（原作の実測）
やり方（実）
  - 状態 l2_m1_play.st（任務 1 の始め。自機は右向き、照準は AUTO）を読み、武器の枠 2 番（B で撃つ。$060FB680、64 バイト）に
    表の行（weapon_rows.json。行の 0 バイト目に番号を入れる。原作が枠に入れる形と同じ）を書き、B を押す。
    武器の枠は $060FB600 から 64 バイトずつ 6 つ（任務 1 では SG-V20・MSL.45-A・MG-120・SHIELD・JP/BST・控えの ASR-15）。
    どの枠に入れても、その枠のボタンで撃てる（MG-120 を Y の枠に入れても撃てた）。
  - 押し方は 3 通り：押し続け、2 フレームおきに 1 フレーム押す、4 フレームおきに 2 フレーム押す。
  - 新しい弾＝物体の表（$06018824 ＋ 120 × 番号、128 個）で、処理（＋04）が変わった・残りの命（＋09）が増えた物。
  - 撃った時（間・弾倉・込め直し）は、枠の弾数（＋08）が減ったフレームで数える（弾の物体の見分けより確か）。
  - 弾の位置は ＋20・＋22（1/16 px）。"""
import sys, os, json, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
ROOT = os.path.dirname(HERE)
R = json.load(open(os.path.join(ROOT, 'assets/original/romdata/leynos2/weapon_rows.json')))
N = json.load(open(os.path.join(ROOT, 'assets/original/romdata/leynos2/weapon_names.json')))
OUT = os.environ.get('L2W_OUT') or os.path.join(ROOT, 'assets/original/romdata/leynos2/weapon_fire.json')
SAVE = str(SATURN_SAVE) + os.sep
OT = 0x06018824; SLOT = 0x060FB600
e = Sat(); e.run(2); _st = {}
def load(name):
    if name not in _st: _st[name] = open(SAVE + name, 'rb').read()
    e.load(_st[name])
def fix_launch_offset():
    """比較用。作業メモリー上で通常弾の初期位置のずれだけを 0 にする。次の load で元に戻る。"""
    # $0602181C の AND #255,R0。乱数を引く回数は変えない。
    if e.peek16(0x0602181C) != 0xC9FF:
        raise RuntimeError('発射処理が想定と異なる')
    e.poke8(0x0602181D, 0)


def fix_launch_spread():
    """比較用。通常弾の散布を決める 2 回の乱数を、回数を保ったまま 0 にする。"""
    # AND #255,R0 の即値だけを変える。次の load で元に戻る。
    for address in (0x060218E0, 0x060218F4):
        if e.peek16(address) != 0xC9FF:
            raise RuntimeError('散布の処理が想定と異なる')
        e.poke8(address + 1, 0)


def setslot(s, k):
    for i, v in enumerate(R[str(k)]):
        if i == 0: v = (k << 8) | (v & 255)
        e.poke8(SLOT + 64 * s + 2 * i, v >> 8); e.poke8(SLOT + 64 * s + 2 * i + 1, v & 255)
def slot(s): return [e.peek16(SLOT + 64 * s + 2 * i) for i in range(32)]
def s16(v): return v - 65536 if v >= 32768 else v
def objs():
    out = {}
    for n in range(128):
        a = OT + 120 * n; p = e.peek16(a + 4) << 16 | e.peek16(a + 6)
        if p: out[n] = (p, e.peek8(a + 9), s16(e.peek16(a + 0x20)) / 16, s16(e.peek16(a + 0x22)) / 16)
    return out
def fire(k, mode, frames=600, state='l2_m1_play.st', s=2, btn='B'):
    load(state); e.run(2); setslot(s, k); e.run(10)
    prev = objs(); shots = []; live = {}; done = []; sl = slot(s); ammo = [[sl[4], sl[9]]]   # ammo[i + 1] が f = i の後
    for f in range(frames):
        e.step([btn] if mode == 'hold' or f % mode[0] < mode[1] else [])
        o = objs(); new = []
        for n, (p, life, x, y) in o.items():
            q = prev.get(n)
            if q is None or q[0] != p or life > q[1]: new.append(n)
        if new: shots.append([f, len(new), sorted({'%08X' % o[n][0] for n in new})])
        for n in new:
            if n in live: done.append(live.pop(n))
            live[n] = [[f] + list(o[n])]
        for n in list(live):
            t = live[n]
            if n not in new and t[-1][0] == f - 1 and n in o and o[n][0] == t[0][1]: t.append([f] + list(o[n]))
        sl = slot(s); ammo.append([sl[4], sl[9]])
        prev = o
    return shots, done + list(live.values()), ammo
def kin(t):
    """弾 1 つの動き：はじめの速さ（px/f）、向き（度。右 0、上が正）、加速（はじめの 2 フレームと最後の差から）、追えたフレーム数、出たときの命。"""
    v = [(b[3] - a[3], b[4] - a[4]) for a, b in zip(t, t[1:])]
    if not v: return {'frames': len(t), 'life0': t[0][2]}
    sp = [math.hypot(*w) for w in v]
    return {'frames': len(t), 'life0': t[0][2], 'v0': [round(v[0][0], 3), round(v[0][1], 3)], 'speed0': round(sp[0], 3), 'speed_max': round(max(sp), 3),
            'speed_last': round(sp[-1], 3), 'deg0': round(math.degrees(math.atan2(-v[0][1], v[0][0])), 1), 'dist': round(math.hypot(t[-1][3] - t[0][3], t[-1][4] - t[0][4]), 1),
            'vs': [[round(a, 3), round(b, 3)] for a, b in v[:40]]}
def measure(k):
    res = {'name': N.get(str(k), '?'), 'modes': {}}
    for mode in ('hold', (2, 1), (4, 2)):
        shots, tracks, ammo = fire(k, mode)
        fr = [i - 1 for i in range(1, len(ammo)) if ammo[i][0] < ammo[i - 1][0]]   # 弾数（＋08）が減ったフレーム
        sf = {x[0]: x[1] for x in shots}
        f1 = next((x[0] for x in shots if x[0] in fr), None); first = [t for t in tracks if t[0][0] == f1]
        res['modes'][str(mode)] = {'shots': len(fr), 'shot_frames': fr[:80], 'gaps': [b - a for a, b in zip(fr, fr[1:])][:80], 'per_shot': [sf.get(f, 0) for f in fr][:20], 'objects': len(shots),
                                   'procs': sorted({p for x in shots for p in x[2]}), 'ammo_first': ammo[0], 'ammo_last': ammo[-1],
                                   'ammo_changes': [[i - 1] + a for i, a in enumerate(ammo) if i == 0 or a != ammo[i - 1]][:60],
                                   'first_shot': [dict(kin(t), proc='%08X' % t[0][1]) for t in first][:24]}
    return res
if __name__ == '__main__':
    ks = [int(a) for a in sys.argv[1:]] or [int(k) for k in sorted(R, key=int) if 3 <= int(k) <= 73]
    out = json.load(open(OUT)) if os.path.exists(OUT) else {}
    for k in ks:
        out[str(k)] = measure(k); m = out[str(k)]['modes']
        print(k, out[str(k)]['name'], {md: (v['shots'], v['gaps'][:6], v['per_shot'][:3]) for md, v in m.items()}, flush=True)
        json.dump(out, open(OUT, 'w'), indent=0, ensure_ascii=False)
