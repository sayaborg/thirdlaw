# レイノス：時計・数えに 2^n−1 の AND を掛けたあとの分かれを全部拾い、「0 の時にする」か「0 の時だけしない」かで分ける（検証 418 章）
#  使い方：python3 romtools/scratch/verify/lymaskscan.py     分かれ beq は 0 の時に飛ぶ。飛び先がすぐ戻る（rts）なら「0 の時だけしない」、bne の飛び先が rts なら「0 の時だけする」
import sys, capstone; sys.path[:0] = ['romtools', 'romtools/scratch/verify']
r = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); C = capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_BIG_ENDIAN | capstone.CS_MODE_M68K_000)
def ins(a): return next(C.disasm(r[a:a + 10], a), None)
rts = lambda t: r[t:t + 2] == b'\x4e\x75'
out = []
for a in range(0x200, 0x16000, 2):
    if r[a] == 0x02 and r[a + 1] >> 3 in (0, 8, 16) or r[a:a + 2] == b'\x02\x2e':
        i = ins(a)
        if not i or not i.mnemonic.startswith('andi') or '#$' not in i.op_str: continue
        k = int(i.op_str.split('#$')[1].split(',')[0], 16)
        if k & (k + 1) or not 0 < k < 0x1000: continue
        b = ins(a + i.size)
        if not b or b.mnemonic[:3] not in ('beq', 'bne'): continue
        src = [ins(q) for q in (a - 4, a - 2, a - 6)]; s = next((x.op_str for x in src if x and x.address + x.size == a and x.mnemonic[:3] in ('mov', 'add', 'sub')), '?')
        t = int(b.op_str.split('$')[1], 16); n = b.address + b.size
        kind = ('0 の時だけしない' if rts(t) else '0 の時に飛ぶ') if b.mnemonic[:3] == 'beq' else ('0 の時だけする' if rts(t) else '0 の時に続ける')
        out.append((kind, k, a, s, t))
for o in sorted(out): print('%s  & %X  $%X  元 %s  飛び先 $%X' % o)
