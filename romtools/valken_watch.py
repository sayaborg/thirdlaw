"""ヴァルケン：状態ファイルから動かし、物（処理の番地で選ぶ）の位置・耐久力・当たりの箱と、自機の耐久力の減りを毎フレーム記録する。
coverage.md の行を「両方」にするための共通の道具（解析 82）。

  python3 romtools/valken_watch.py <状態ファイル名> <フレーム数> [--h=AD22,AE00] [--keys=RIGHT,B] [--every=8]
                                  [--god] [--px=X --py=Y（自機の画面の位置を毎フレーム置く）] [--all] [--shot=名前]

- 物は主記憶 $0600〜$1A00 を 2 バイトおきに見て、+2 が $8283・$8483（処理の bank 82・84）の所を物の枠とする（+0 処理、+8 箱、+A 耐久力、+22/+26 画面 x/y、+18〜1E 速さ 16.16、+30 時計）。
- --god：自機の耐久力（$14D4）を毎フレーム 256 に戻す。そのとき減った量を「傷」として、近くの物と一緒に書く。
- --jump=N：N フレームごとに 10 フレーム B（跳ぶ）を押す。
- --talk：会話の窓が出ている間（$3CE＝1）、B を押して送る。
- --put=種類:x:y[:副番号]/…：--at=フレーム（既定 0）に、その物を画面の位置へ置く（valken_put.py）。
- --all：処理を問わず、出た物・消えた物をすべて書く。
"""
import sys, struct, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
from valken_put import put

A = dict(a.split('=', 1) if '=' in a else (a, '1') for a in sys.argv[3:])
ROMD = '/home/claude/rom/valken/'
rom = open(ROMD + [f for f in os.listdir(ROMD) if f.endswith('.sfc') or f.endswith('.smc')][0], 'rb').read()
lo = lambda b, a: ((b & 0x7f) << 15) | (a & 0x7fff)
ST = '/home/user/thirdlaw/assets/original/romdata/states/'
e = Emu('v'); e.load(open(ST + sys.argv[1], 'rb').read())
R = lambda: e.ram()[0x7e0000]
rd = lambda r, a: struct.unpack_from('<H', r, a)[0]
s16 = lambda v: v - 65536 if v >= 32768 else v
def W(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0000 + a + 1, '|u1', (v >> 8) & 255)
H = set(int(x, 16) for x in A.get('--h', '').split(',') if x)
keys = [k for k in A.get('--keys', '').split(',') if k]
every = int(A.get('--every', '8'))
box = lambda bx: struct.unpack('<4h', rom[lo(0x83, bx):lo(0x83, bx) + 8]) if bx else None

def slots(r):
    out = {}
    for b in range(0x0600, 0x1A00, 2):
        if rd(r, b + 2) in (0x8283, 0x8483) and rd(r, b) >= 0x8000:
            out[b] = dict(h=rd(r, b), x=s16(rd(r, b + 0x22)), y=s16(rd(r, b + 0x26)), hp=s16(rd(r, b + 0xA)), bx=rd(r, b + 8),
                          vx=s16(rd(r, b + 0x1A)) + rd(r, b + 0x18) / 65536, vy=s16(rd(r, b + 0x1E)) + rd(r, b + 0x1C) / 65536, t=s16(rd(r, b + 0x30)))
    return out

prev = {}
for f in range(int(A.get('_n', sys.argv[2]))):
    if '--god' in A: W(0x14D4, 256)
    if '--px' in A: W(0x14EC, int(A['--px']))
    if '--py' in A: W(0x14F0, int(A['--py']))
    if '--put' in A and f == int(A.get('--at', '0')):
        for q in A['--put'].split('/'):
            k, qx, qy, *qs = q.split(':'); put(e, int(k, 16), int(qx), int(qy), int(qs[0]) if qs else 0, log=True)
    hp0 = 256 if '--god' in A else rd(R(), 0x14D4)
    talk = '--talk' in A and R()[0x3CE] == 1
    jump = '--jump' in A and f % int(A['--jump']) < 10
    e.step(keys + (['B'] if (talk and f % 8 < 4) or jump else []))
    r = R(); hp1 = rd(r, 0x14D4); px, py = s16(rd(r, 0x14EC)), s16(rd(r, 0x14F0))
    cur = slots(r)
    for b, s in cur.items():
        p = prev.get(b)
        if (not p or p['h'] != s['h']) and ('--all' in A or s['h'] in H):
            print(f, 'でた', hex(b), '処理 %04X' % s['h'], 'x', s['x'], 'y', s['y'], '耐', s['hp'], '箱', hex(s['bx']), box(s['bx']), 'v %.3f %.3f' % (s['vx'], s['vy']))
    for b, p in prev.items():
        if (b not in cur or cur[b]['h'] != p['h']) and ('--all' in A or p['h'] in H):
            print(f, 'きえた', hex(b), '処理 %04X' % p['h'], 'x', p['x'], 'y', p['y'], '耐', p['hp'])
    if hp1 < hp0:
        near = sorted(((abs(s['x'] - px) + abs(s['y'] - py), '%04X' % s['h'], s['x'], s['y']) for s in cur.values()))[:3]
        print(f, '傷', hp0 - hp1, '自機', px, py, '近い物', near)
    if f % every == 0:
        for b, s in cur.items():
            if s['h'] in H:
                print(f, '  ', hex(b), '%04X' % s['h'], 'x', s['x'], 'y', s['y'], '耐', s['hp'], 'v %.3f %.3f' % (s['vx'], s['vy']), 't', s['t'], '| 自機', px, py, '耐', hp1, 'カメラ', rd(r, 0x1BC), rd(r, 0x1BE), '元', rd(r, 0x19CC))
    prev = cur
if '--shot' in A: e.shot(A['--shot'])
