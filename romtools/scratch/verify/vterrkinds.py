# ヴァルケン：種類ごとに、処理からたどれる範囲で地形を見る処理を呼ぶかを拾う（検証 386 章。プ）
#  たどる物：同じバンクの JSR・JMP・分かれ、JSL $82xxxx、段の置きかえ（LDA #番地 → STA $00、処理の中で $A8DD へ渡す番地）、組（+2A）の表の段。
# 使い方：python3 … < vkinds.py の出力（種類の行）／ python3 … 番地 [番地 …]
import sys, re, glob, struct
sys.path[:0] = ['romtools']; import dis65816 as D
R = open(glob.glob('/home/claude/rom/valken/*.sfc')[0], 'rb').read(); T = {0xA2E6: 'A2E6 飛ぶ機体の当たり', 0x865D: '865D 点', 0x8652: '8652', 0x8662: '8662 点', 0x8676: '8676', 0x85DF: '85DF 足もと', 0x85F3: '85F3'}
def one(pc, m, x): return D.dis1(R, 0x82, pc, m, x)
def walk(h):
    seen, q, hit, grp, st = set(), [h], {}, 0, set()
    while q:
        pc = q.pop(); m = x = False; imm = None
        for _ in range(400):
            if pc in seen or not 0x8000 <= pc < 0x10000: break
            seen.add(pc); r = one(pc, m, x); op = R[D.lorom(0x82, pc)]; a = R[D.lorom(0x82, pc) + 1] | R[D.lorom(0x82, pc) + 2] << 8
            L, m, x = r['n'], r['m8'], r['x8']
            if op == 0xA9 and not m: imm = a
            if op == 0x85 and a & 255 == 0 and imm and imm >= 0x8000: q.append(imm); st.add(imm)
            if op in (0x20, 0x4C):
                if a in T: hit[a] = hit.get(a, []) + [pc]
                else: q.append(a)
                if op == 0x20 and imm == pc and imm: st.add(pc)
            if op == 0x22 and R[D.lorom(0x82, pc) + 3] == 0x82: q.append(a)
            if op in (0x10, 0x30, 0x50, 0x70, 0x80, 0x90, 0xB0, 0xD0, 0xF0): q.append((pc + 2 + ((a & 255) ^ 0x80) - 0x80) & 0xFFFF)
            if op == 0xA6 and a & 255 == 0x2A: grp += 1
            pc += L
            if op in (0x60, 0x6B, 0x40, 0x4C, 0x5C, 0x6C, 0x7C, 0x80, 0xDC): break
    return hit, grp, st
if __name__ == '__main__':
    if len(sys.argv) > 1: L = [(a, int(a, 16)) for a in sys.argv[1:]]
    else: L = [(l.split('|')[0].strip() + ' ' + l.split('|')[-1].strip()[:40], int(m[1], 16)) for l in sys.stdin for m in [re.search(r'\| \$82:([0-9A-F]{4}) \|', l)] if m]
    for n, h in L:
        hit, g, st = walk(h); print('%-34s $82:%04X' % (n, h), '見る ' + '・'.join('%s@%s' % (T[a], ','.join('%04X' % p for p in v[:4])) for a, v in hit.items()) if hit else '見ない', '組の表を引く %d' % g if g else '', '段', len(st))
