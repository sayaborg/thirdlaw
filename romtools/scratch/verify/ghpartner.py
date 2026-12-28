#!/usr/bin/env python3
"""原作ガンハザードの僚機 9 種類を、同じ面に連れて出て測る。python3 romtools/scratch/verify/ghpartner.py [絵の置き場]
デバッグ画面の FRIEND で選ぶ（1〜9）。僚機の枠は $1C4A が指し、残りの弾（仕事の量）は $1C4E、段は $1C48。
自機は動かさず傷も受けない。僚機は始めに満タン（＋3E）へ直し、40 秒の間合い・残りの減り方・傷を見る。
最後に耐久を 0 にして、離れる時の台詞の人を絵に残す。"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '..', '..')]

import gunhazard as H  # noqa: E402
from ghplay import WRAM, u  # noqa: E402

NAME = 'BOMBARD REPAIR EXPLOSIVE SHIELD FIREPOWER MINI CHOP NORMAL RADAR'.split()
g = H.Game(); e = g.e
put = lambda a, v: e.data.memory.assign(0x7E0000 + a, '<u2', v)
ME = 0xE00   # 自機の枠
near = lambda v: v - 65536 if v > 32767 else v


def enter(friend, stage='1-3'):
    e.load(g.menu)
    for key, n in (('DOWN', 1), ('RIGHT', friend), ('DOWN', 4), ('RIGHT', H.STAGES.index(stage))):
        for _ in range(n): e.tap(key, 4, 6)
    for f in range(430): e.step(['START'] if f < 6 else [])
    for f in range(400):
        w = e.ram()[WRAM]; heal(w); e.step(['A'] if f % 16 < 4 else [])


def heal(w):
    for p in (u(w, 0x1C4A), ME):
        if p: put(p + 0x24, u(w, p + 0x3E))


def bombard():
    """支援砲撃：呼んだ時の係 $9C43 を始め、敵の耐久の減り方を見る"""
    enter(1); p = u(e.ram()[WRAM], 0x1C4A); hp = {}
    for a, v in ((0x16, 0), (0x1A, 0), (0x2A, 0), (0x26, 0xF40), (0x1C, 0), (0, 0x9C43)): put(p + a, v)
    for f in range(700):
        w = e.ram()[WRAM]
        for a in range(0xF40, 0x12C0, 0x40):
            now = u(w, a + 0x24)
            if u(w, a) and now < hp.get(a, 0): print(f'  支援砲撃：{f} f に敵の耐久 {hp[a]}→{now}、残り {u(w, 0x1C4E)}')
            hp[a] = now if u(w, a) else 0
        e.step([])


def repair():
    """修理：自機の耐久を 1/4 にして、戻り方を見る"""
    enter(2); full = u(e.ram()[WRAM], ME + 0x3E); put(ME + 0x24, full // 4); old = full // 4; log = []; left = u(e.ram()[WRAM], 0x1C4E)
    for f in range(3000):
        w = e.ram()[WRAM]; p = u(w, 0x1C4A); now = u(w, ME + 0x24)
        if p: put(p + 0x24, u(w, p + 0x3E))
        if now > old: log.append((f, now - old))
        old = now; e.step([])
    print(f'  修理：満タン {full}、{full // 4} から。戻った f と量 {log[:6]} … {log[-2:]}、{len(log)} 回、合計 {sum(n for _, n in log)}、残り {left}→{u(w, 0x1C4E)}')


def power():
    """武器の威力：僚機の段（枠の ＋2E の下 3 bit）を 0〜4 に変えて、出た弾の威力（弾の枠の ＋24）を読む。$DDE2・$DDE5 は敵の弾、$BB4B は自機のバルカン"""
    for k in (3, 5, 6, 7, 8):
        for step in range(5):
            enter(k); seen = {}; old = {a: 1 for a in range(0x880, 0xE00, 0x40)}
            for f in range(700):
                w = e.ram()[WRAM]; heal(w); p = u(w, 0x1C4A)
                if p: put(p + 0x2E, u(w, p + 0x2E) & 0xFFF8 | step)
                for a in old:
                    h = u(w, a)
                    if h and not old[a] and h not in (0xDDE2, 0xDDE5, 0xBB4B): seen.setdefault((hex(h), u(w, a + 0x24)), []).append(f)
                    old[a] = h
                e.step([])
            print(f'  武器の威力：{NAME[k - 1]} 段 {step + 1}', {q: len(v) for q, v in seen.items()}, flush=True)


def main(out):
    for k, name in enumerate(NAME):
        enter(k + 1); w = e.ram()[WRAM]; p = u(w, 0x1C4A); full = u(w, p + 0x3E) if p else 0; left = u(w, 0x1C4E); dx, used, hurt = [], [], 0
        for f in range(2400):
            w = e.ram()[WRAM]; p = u(w, 0x1C4A)
            if p: dx.append(near((u(w, p + 0x16) - u(w, ME + 0x16)) & 0xFFFF)); hurt += max(0, full - u(w, p + 0x24)); put(p + 0x24, full)
            put(ME + 0x24, u(w, ME + 0x3E)); n = u(w, 0x1C4E)
            if n < left: used.append(f)
            left = n; e.step([])
        gap = sorted(b - a for a, b in zip(used, used[1:]))
        print(f'{name}：耐久 {full}、残り {left + len(used)}→{left}（使った間 {gap[:1]}〜{gap[-1:]} f、まん中 {gap[len(gap) // 2] if gap else "—"}）、横の位置 {min(dx, default=0)}〜{max(dx, default=0)} px、受けた傷 {hurt}', flush=True)
        if out and p:
            put(p + 0x24, 0)
            for f in range(150): e.step([])
            e.img().convert('RGB').save(os.path.join(out, f'partner_{name}.png'))


if __name__ == '__main__': bombard(); repair(); power(); main(sys.argv[1] if len(sys.argv) > 1 else None)
