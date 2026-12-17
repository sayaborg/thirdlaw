"""検証 146：レイノス 1 面の「基地の守りがもたない」（文 $1E136、$FCAA〜）が出る時を、$807A・基地の耐久力と並べて記録する（実）。
  python3 lybase.py f数   （st_stage1.bin から。自機は耐久力を保ち、動かさない）"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from leynos_watch import emu, mem, w16, D
e = emu(); e.load(open(D + (os.environ.get('ST') or 'st_stage1.bin'), 'rb').read()); e.run(1)
s16 = lambda v: v - 65536 if v >= 32768 else v
prev = None
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
    e.step(['START'] if f < 4 and not os.environ.get('ST') else [])
    m = mem(e); v = (s16(w16(m, 0x807A)), w16(m, 0xDA1A) << 16 | w16(m, 0xDA1C), w16(m, 0xDA22) << 16 | w16(m, 0xDA24))
    if v != prev: print(f, '$807A', v[0], '文 $DA1A %X' % v[1], '$DA22 %X' % v[2]); prev = v
# 2 つ目：$807A を −1 にして、文と、そのあとを見る（引数 2 つ目に何か書いたとき）
if len(sys.argv) > 2:
    e.data.memory.assign(0xFF0000 + 0x807A, '>i2', -1); prev = None
    for f in range(1500):
        e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16); e.step([])
        m = mem(e); v = (s16(w16(m, 0x807A)), w16(m, 0xDA1A) << 16 | w16(m, 0xDA1C), w16(m, 0xDA22) << 16 | w16(m, 0xDA24), w16(m, 0x8000) << 16 | w16(m, 0x8002))
        if v != prev: print('−1 のあと', f, '$807A', v[0], '文 %X' % v[1], '$DA22 %X' % v[2], '係 $8000 %X' % v[3]); prev = v
    e.shot('/tmp/v121/ly_after.png')
