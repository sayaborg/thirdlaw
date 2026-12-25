"""検証 632：レイノス2 の出撃の準備で、装置・装甲を替えて任務 1 へ出る。任務に入った時の状態と主記憶を残す（実）。
  python3 -W ignore l2equip.py 名前 出す所 [装置 4 つ 例 1,8,39,0] [装甲の番号 1〜10] [段]
  環境の値 BODY で機体（0〜7）、MOB・WPN・REP で力の配り方の点を替える（検証 633）"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from rom_paths import SATURN_SAVE
from saturn_emu import Sat
nm, out = sys.argv[1:3]; dev = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '1,8,0,0').split(',')]
arm = int(sys.argv[4]) if len(sys.argv) > 4 else 1; lv = int(sys.argv[5]) if len(sys.argv) > 5 else 20
e = Sat(); e.run(2); e.load((SATURN_SAVE / 'l2_setup2.st').read_bytes()); e.run(2)
P = {0x0605DE08: int(os.environ.get("BODY", "1")), **{0x0606EA5A + i: d for i, d in enumerate(dev)}, 0x0605DE09: arm, 0x0605DE0A: lv, 0x0605DE0B: int(os.environ.get("MOB","22")), 0x0605DE0C: int(os.environ.get("WPN","21")), 0x0605DE0D: int(os.environ.get("REP","22"))}
print(nm, '始めの値', {hex(a): e.peek8(a) for a in P})
def put():
    for a, v in P.items(): e.poke8(a, v)
put()
for i in range(5): e.run(4, ['DOWN']); e.run(12); put()
e.run(6, ['B']); e.run(200)
print('出撃の組', bytes(e.peek8(0x0606E7DA + i) for i in range(92)).hex(' ', 2))
for k in range(52): e.run(6, ['B']); e.run(100)
open(out + '/' + nm + '.st', 'wb').write(e.save()); m = bytearray(e.ram()[0x100000:0x200000]); m[0::2], m[1::2] = m[1::2], m[0::2]; open(out + '/' + nm + '.bin', 'wb').write(m)
print(nm, '耐久', e.peek16(0x060189A8))
