"""検証 554：ヴァルケン・レイノスの番地に「自分へ飛ぶ」命令を書いた ROM の写し（/tmp。コミットしない）で動かし、通った f に止まるかを見る（実）。
 python3 romtrap.py v|l 状態 番地[,…] [f の数] [押すボタン f:ボタン:長さ …] [hp0＝5 f 目に自機の耐久を 0]"""
import sys, os; sys.path[:0] = ['romtools']
import emu
g, st, AA = sys.argv[1], sys.argv[2], sys.argv[3].split(','); X = sys.argv[4:]; N = int(X[0]) if X and X[0].isdigit() else 200
P = [(int(a), b, int(c)) for a, b, c in (q.split(':') for q in X if q.count(':') == 2)]
B = open(('assets/original/romdata/states/%s.bin' if g == 'v' else 'assets/original/romdata/states/leynos/%s.bin') % st, 'rb').read(); R0 = open(emu.ROM[g], 'rb').read()
def off(a): b, w = a.split(':') if ':' in a else ('0', a); return (int(b, 16) & 0x7F) * 0x8000 + (int(w, 16) & 0x7FFF) if g == 'v' else int(w, 16)
def run(a):
    r = bytearray(R0)
    if a: r[off(a):off(a) + 2] = b'\x80\xfe' if g == 'v' else b'\x60\xfe'
    p = '/tmp/_trap%d.%s' % (os.getpid(), 'sfc' if g == 'v' else 'md'); open(p, 'wb').write(r); emu.ROM[g] = p; e = emu.Emu(g); os.unlink(p); e.load(B); k = 0x7E0000 if g == 'v' else 0xFF0000; q = None; s = 0
    for f in range(N):
        if 'hp0' in X and f == 5: e.data.memory.assign(0x7E14D4, '<u2', 0) if g == 'v' else e.data.memory.assign(0xFF8000 + 0x0, '|u1', e.ram()[k][0x8000])
        e.step([b for t, b, l in P if t <= f < t + l]); m = e.ram()[k]; c = m[0x14CA:0x1504] + m[0x19C0:0x19D8] if g == 'v' else m[0xB000:0xB080] + m[0xE000:0xF100]
        s = s + 1 if c == q else 0; q = c
        if s >= 5: return f - 5
    return None
b = run(None); print(g, st, 'わな無し', '止まって見える f%d' % b if b is not None else '動く', '｜', ' '.join('%s:%s' % (a, 'f%d' % f if (f := run(a)) is not None else '—') for a in AA), ' '.join(X), flush=True)
