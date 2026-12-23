# レイノス：自機の弾が敵に当たる f の 1 つ前へ戻り、耐久を、弾の傷 d ちょうど・d＋1・d−1 にしてやり直し、ちょうど 0 で倒れるかを見る（検証 416 章）
#  使い方：python3 -W ignore romtools/scratch/verify/lyexact0.py 状態…    出力は、当たったあとの耐久と、40 f のうちに枠に出た処理の並び
import sys; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
from leynos_watch import emu, mem, w16, sb, D, SLOTS
e = emu()
def wb(a, v): e.data.memory.assign(0xFF0000 + a, '|u1', v & 255)
FOE = [a for a in SLOTS if 0xB3A0 <= a < 0xB558]; seen = set()
for st in sys.argv[1:]:
    try: e.load(open(D + st + '.bin', 'rb').read()); e.step([]); mem(e)
    except Exception: continue
    for f in range(700):
        wb(0xB044, 16); pad = ['RIGHT', 'B'] if f % 3 == 0 else ['RIGHT']; m0 = mem(e); sv = e.save(); e.step(pad); m = mem(e)
        for a in FOE:
            h, p, q = w16(m0, a), sb(m0[a + 0x14]), sb(m[a + 0x14])
            if not h or w16(m, a) == 0 or h in seen or not 0 < p - q < 60 or q < 0: continue
            seen.add(h); d = p - q; keep = e.save(); print(st, 'f', f, '的 %X' % h, '耐久', p, '傷', d)
            for n, v in (('ちょうど 0', d), ('1 残る', d + 1), ('−1', d - 1)):
                e.load(sv); wb(a + 0x14, v); e.step(pad); q1 = sb(mem(e)[a + 0x14]); L = [h]
                for g in range(40):
                    k = w16(mem(e), a)
                    if k != L[-1]: L.append(k)
                    e.step([])
                print('    %s：耐久 %d、枠の処理 %s' % (n, q1, ' '.join('%X' % k for k in L[:5])))
            e.load(keep); sys.stdout.flush()
