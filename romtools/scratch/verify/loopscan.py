# ヴァルケン：回数の決まった輪（DEX／DEY／DEC のあと上へ戻る）のうち、中で物を出す（$827B・$849D33・$82:827B）所と、始めの値（検証 419 章）
import glob
r = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read(); r = r[len(r) % 0x8000:]
for bk in (2, 4):
    B = r[bk * 0x8000:(bk + 1) * 0x8000]
    for i in range(0x7FF0):
        if B[i] in (0x10, 0xD0) and B[i + 1] >= 0x80 and (B[i - 1] in (0xCA, 0x88, 0x3A) or B[i - 2] == 0xC6 or B[i - 1] in (0x68, 0xFA, 0x7A)):
            t = i + 2 + B[i + 1] - 256; body = B[t:i]
            if any(p in body for p in (b'\x20\x7b\x82', b'\x22\x33\x9d\x84', b'\x20\xae\x81', b'\x20\x69\x81', b'\x22\xf2\xdc\x84')):
                pre = B[max(0, t - 12):t]; v = [(hex(pre[k]), pre[k + 1] | pre[k + 2] << 8) for k in range(len(pre) - 2) if pre[k] in (0xA9, 0xA2, 0xA0)]
                print('$%02X:%04X → %04X %s 始め %s' % (0x80 + bk, 0x8000 + i, 0x8000 + t, 'BPL＝N＋1' if B[i] == 0x10 else 'BNE＝N', v[-3:]))
