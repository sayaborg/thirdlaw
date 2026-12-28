"""ガンハザード：面 1-4 から続けて 1-5 に入り、機体を降りた人の動き・拳銃・乗り降りを測る：ghfoot.py（1 分ほど。状態は /tmp/ghfoot_*.st に残す）
人の枠は $0E40（機体は $0E00）。1-5 をデバッグ画面から直接始めると機体のままなので、1-4 を通して入る"""
import sys; import os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..'))
import numpy as np
from gunhazard import WRAM, Game
from gunhazard_map import cam, guard, right, tap
MAN, STEP = 0xE40, 0x1CE4
ASK, songs = 0x1F00, ['20', '25', '0B']   # 音の係への頼み（$10 曲と番号）。頼まれた時の状態を残し、gunhazard_song.py が録る
two = lambda w, a: int(np.frombuffer(bytes(w[a:a + 2]), '<i2')[0])
four = lambda w, a: int(np.frombuffer(bytes(w[a:a + 4]), '<i4')[0]) / 65536
g = Game(); g.start(0, '1-4', 30); e = g.e; ram = lambda: e.ram()[WRAM]; full = [0]; SAVE = {2, 9, 14}


def heal():
    if 0 < two(ram(), MAN + 0x24) < 120: e.data.memory.assign(0x7E0000 + MAN + 0x24, '<u2', 220)



def song():
    w = ram()
    if w[ASK] == 0x10 and '%02X' % w[ASK + 1] in songs: songs.remove('%02X' % w[ASK + 1]); open('/tmp/ghfoot_%02X.st' % w[ASK + 1], 'wb').write(e.save())


for f in range(14000):   # 段 9 は橋から下へ降りる（$1CE4。gunhazard_script.py）
    w = ram(); step = two(w, STEP)
    if f > 10000 and not step: break
    song() if f < 400 else None
    if step in SAVE: SAVE.remove(step); open(f'/tmp/ghfoot_s{step}.st', 'wb').write(e.save())   # 面 1-4 の絵を取り出す所（gunhazard_stage.py base）
    guard(e, full); e.step((['LEFT'] * (two(w, 0xE16) > 150) or ['DOWN'] + ['B'] * (f % 60 < 8)) if step == 9 else right(f))
for t in range(2400): e.step(tap(t)); song() if t < 100 else None
cell = e.save(); open('/tmp/ghfoot_cell.st', 'wb').write(cell)


def run(keys):
    e.load(cell); R = []
    for k in keys: e.step(k); w = ram(); R.append([four(w, MAN + a) for a in (0xC, 0x10, 0x14, 0x18)])
    return np.array(R)


R = run([['LEFT']] * 60); print(f'歩き {abs(R[:, 0]).max():.4f} px/f')
R = run([['LEFT']] * 3 + [[]] * 3 + [['LEFT']] * 50); print(f'左を 2 度押す {abs(R[:, 0]).max():.4f} px/f（走らない）')
R = run([['B']] * 4 + [[]] * 60); print(f'跳ぶ 高さ {R[0, 3] - R[:, 3].min():.1f} px、落下 {np.median(np.diff(R[8:40, 1])):.4f} px/f²')
R = run([['B']] * 80); print(f'押し続けると、頂点から噴射で上がる：上限 {-R[50:, 1].min():.3f} px/f、加速 {-np.median(np.diff(R[25:50, 1])):.4f} px/f²')
e.load(cell)   # ブレンダに近づくと会話が始まり、扉を爆破する
for t in range(5900): e.step((['LEFT'] if t < 400 else []) + tap(t))
for t in range(660): e.step(['RIGHT'] + tap(t) + ['B'] * (60 < t < 130))   # 寝台を越え、倒れた兵の銃を拾って右の端へ
gun, seen = e.save(), {}; open('/tmp/ghfoot_gun.st', 'wb').write(gun)
for t in range(120):
    e.step(['LEFT'] * (t < 6) + ['Y'] * (t > 20)); w = ram(); now = {a for a in range(0x8C0, 0xE00, 0x40) if w[a] | w[a + 1]}
    for a in now - set(seen): print(f'拳銃 {t} f：速さ {four(w, a + 0xC):.2f} px/f、威力 {two(w, a + 0x24)}')
    seen = dict.fromkeys(now)
e.load(gun)
for t in range(440): e.step(['DOWN', 'B'] if 25 < t < 35 else []); song() if t < 200 else None   # 下とジャンプで出口に入る
open('/tmp/ghfoot_down.st', 'wb').write(e.save())
P, wait, n = [], [], 0
for t in range(6000):   # 下の道を右へ。機体の枠に着くと、触れただけで乗る
    w = ram(); c = cam(w); x, y = two(w, MAN + 0x16) + c[0], two(w, MAN + 0x1A) + c[1]; P.append((x, y))
    if not w[MAN] | w[MAN + 1]: print(f'{t} f：機体（横 {two(w, 0xE16) + c[0]}）に乗った'); break
    if not wait and t > 60 and len(set(P[-40:])) < 4: wait = [['RIGHT', 'B']] * (20 if 760 < x < 1700 and y > 120 else [50, 110][n % 2]); n += 1
    e.step((wait.pop() if wait else ['RIGHT']) + tap(t) + ['Y'] * (t % 4 < 3)); heal()
for t in range(700): e.step(tap(t))
for t in range(120): e.step(['SELECT'] if 5 < t < 15 else [])
w = ram(); print('SELECT で降りた' if w[MAN] | w[MAN + 1] else '降りない', '人の耐久', two(w, MAN + 0x24)); open('/tmp/ghfoot_out.st', 'wb').write(e.save())
