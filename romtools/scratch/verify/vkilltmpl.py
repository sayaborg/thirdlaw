"""設計の見直し 79：配置表の種類の番号を持たない物（ひな形の番地で分かっている物）が、倒した数（$84:D53E）に入るかを、vkillpath.py と同じたどり方で見る。
  使い方：python3 romtools/scratch/verify/vkilltmpl.py"""
import sys, io, contextlib
sys.path[:0] = ['romtools', 'romtools/scratch/verify']
with contextlib.redirect_stdout(io.StringIO()): import vkillpath as K
T = {'場面4 本体': 0xB0D6, '場面5 v5suit': 0xBB35, '場面7 v7fly': 0xA43F, '場面8 v8part': 0xA804, '場面8 v8gun': 0xA7F2, '場面8 v8esc': 0xA6D4, '場面9 v9boss': 0xB1D5, '場面10 v10drift': 0xB554,
     '場面11 v11gun': 0xF290, '場面11 v11boss': 0xB92D, '場面14 エース': 0xC724, '場面14 v14bit': 0xC79A, '場面14 落ちる bit': 0xC806, '場面17 本体': 0xC94A, **{'場面17 部品 %X' % a: a for a in range(0xC965, 0xC9F0, 0x17)}}
for n, y in T.items():
    st = [(0x82, K.W(0x83, y))]; se = K.W(0x83, y + 0x12); z = 0
    if se >= 0x8000:
        w = [K.W(0x83, se + 2 * i) for i in range(16)]; st += [(0x82, x) for x in w[:4] if x >= 0x8000]; z = w[14]
        if z >= 0x8000: st.append((0x82, z))
    h = K.crawl(st); print('%-14s %04X 処理 %04X 点 %5d ＋12 %04X ＋1C %04X | 得点 %s | 数え %s' % (n, y, K.W(0x83, y), K.W(0x83, y + 12), se, z, ' '.join(sorted(h[K.SC])) or '無', ' '.join(sorted(h[K.DR])) or '無'))
