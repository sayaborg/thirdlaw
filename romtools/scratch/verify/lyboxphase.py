"""検証 570：レイノスの物の、処理ごとの当たりの箱の番号（＋$10。11 は空）を、倒す前と後で並べる。各状態で、初めて見た処理の物 1 つの耐久（＋$14）を −1 にし、処理と箱の替わりを書く。
 python3 lyboxphase.py 進める f"""
import sys, glob, os; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
import struct
from emu import Emu, ROM
N = int(sys.argv[1]); e = Emu('l'); R = open(ROM['l'], 'rb').read(); seen = set()
box = lambda k: 'なし' if k * 8 + 0xBDAC > len(R) else ('空' if k == 11 else '%d%s' % (k, list(struct.unpack('>4h', R[0xBDA4 + 8 * k:0xBDAC + 8 * k])) if k < 64 else ''))
def ram(): B = e.data.memory.blocks; k = max(B); b = bytes(B[k]); return b
def W(b, a): return b[a ^ 1] << 8 | b[a + 1 ^ 1]
def put(a, v):
    for i, x in ((0, v >> 8), (1, v & 255)): e.data.memory.assign(0xFF0000 + a + i, '|u1', x)
if __name__ == '__main__':
    for p in sorted(glob.glob('assets/original/romdata/states/leynos/*.bin')):
        raw = open(p, 'rb').read()
        try: e.load(raw); e.step([])
        except Exception: continue
        from leynos_watch import mem, w16
        m = mem(e); todo = {w16(m, s): s for s in range(0xB3A0, 0xB559, 0x2C) if w16(m, s) and w16(m, s + 0x10) >> 8 != 11}
        for h, s in todo.items():
            if h in seen: continue
            seen.add(h); e.load(raw); e.step([]); put(s + 0x14, 0xFFFF); log = []
            for f in range(N):
                put(0xB044, 300); (f % 8 == 0 and w16(m, s) and put(s + 0x14, 0xFFFF)); e.step([]); m = mem(e); v = (w16(m, s), w16(m, s + 0x10) >> 8)
                if not log or log[-1][1] != v: log.append((f, v))
                if not v[0]: break
            print(os.path.basename(p)[3:-4], '%04X' % h, ' '.join('%d:%04X/%s' % (f, a, box(b)) for f, (a, b) in log[:7]))
