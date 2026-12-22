# ヴァルケン：地形を見る処理（$82:8640〜$8670 の入口と、それを呼ぶ道具）を呼ぶ所を ROM から全部拾う（検証 383 章）。使い方：python3 romtools/scratch/verify/vterrcalls.py
import re, glob
r = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read()
def calls(t, bank=0x82):
    o = []
    for b in range(0x80, 0x88):
        s = r[(b & 0x7F) * 0x8000:][:0x8000]
        if b == bank: o += ['%02X:%04X' % (b, 0x8000 + m.start()) for op in (0x20, 0x4C) for m in re.finditer(re.escape(bytes([op, t & 255, t >> 8])), s)]
        o += ['%02X:%04X' % (b, 0x8000 + m.start()) + 'L' for op in (0x22, 0x5C) for m in re.finditer(re.escape(bytes([op, t & 255, t >> 8, bank])), s)]
    return o
if __name__ == '__main__':
    for t in range(0x8630, 0x8680):
        c = calls(t)
        if c: print('$82:%04X' % t, len(c), ' '.join(c))
