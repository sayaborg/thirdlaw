"""検証 342：レイノスで、自機の位置（$B03C 横・$B038 縦）を読んだあとに定数と比べる所を全部拾い、処理（枠の番地）ごとに並べる（プ）。 python3 lyrange.py"""
import sys, struct, re; sys.path.insert(0, 'romtools')
import emu
from capstone import *
rom = open(emu.ROM['l'] if isinstance(emu.ROM, dict) else emu.ROM, 'rb').read(); md = Cs(CS_ARCH_M68K, CS_MODE_M68K_000)
sg = lambda v: v - 65536 if v > 32767 else v
hits = [a for a in range(0x1A00, 0x10000, 2) if rom[a:a + 2] in (b'\xb0\x3c', b'\xb0\x38')]
seen = set(); out = []
for h in hits:
    a = h - 2
    if a in seen: continue
    i = next(md.disasm(rom[a:a + 10], a), None)
    if i is None or 'b03' not in i.op_str: continue
    L = []; p = a
    for _ in range(60):   # 〔訂正 537：前は 16 命令で切っていて、44 か所のうち 19 か所で続きを落としていた〕
        i = next(md.disasm(rom[p:p + 10], p), None)
        if i is None or i.mnemonic in ('rts', 'jmp'): break
        if '$b03c.w' in i.op_str or '$b038.w' in i.op_str: seen.add(p)
        if re.match(r'(cmpi|addi|subi|btst)', i.mnemonic) or 'b03' in i.op_str or i.mnemonic[0] == 'b':
            o = re.sub(r'#\$([0-9a-f]+)', lambda m: '#%d' % sg(int(m[1], 16)) if len(m[1]) <= 4 else m[0], i.op_str); L.append(i.mnemonic.split('.')[0] + ' ' + o.replace('$b03c.w', '自X').replace('$b038.w', '自Y'))
        p += i.size
    if any(x.startswith('cmpi') or x.startswith('addi') for x in L): out.append((a, L))
for a, L in out: print('$%04X' % a, ' | '.join(L))
print(len(out))
