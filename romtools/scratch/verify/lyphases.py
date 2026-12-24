# レイノス：物の処理が、自分の枠の先頭を別の番地に書きかえる所を並べ、前と後の処理が呼ぶ共通の道具の違いを出す（検証 596 章。ヴァルケン版は vphases.py）。使い方：python3 lyphases.py
#  処理は番地から読み、分かれも、名前の無い下の処理の中もたどる。jmp (表) で分かれる所は追えない（印 表）
import sys, struct; sys.path[:0] = ['romtools']
from capstone import Cs, CS_ARCH_M68K, CS_MODE_M68K_000
from emu import ROM
r = open(ROM['l'], 'rb').read(); md = Cs(CS_ARCH_M68K, CS_MODE_M68K_000); W = lambda a: r[a] << 8 | r[a + 1]
T = {0x243A: '重さ', 0x749C: '動く＋狭い枠で消える', 0xBBBC: '耐久＋広い枠', 0xBBC4: '広い枠', 0xBC54: '耐久＋狭い枠', 0xBC5A: '狭い枠', 0x185E: '地形', 0x19AE: '地形の点', 0x19C8: '地形の点', 0x19D0: '地形の点', 0x4D1C: '当たり', 0x4D7E: '触れる', 0x4DDA: '触れる', 0x4D10: '当たり',
     0xD46E: '操縦', 0xD36C: '加速', 0xD3A2: '加速', 0xD3F6: '加速', 0x1A76: '描く', 0x1AD0: '描く', 0x1ADA: '描く', 0x1A70: '描く', 0x5DB2: '銃', 0x5E4C: '銃', 0x5EBE: '銃', 0xE7F8: '弾', 0xE804: '弾', 0xBB18: '弾の枠', 0x2C4E: '撃つ', 0x6CD2: '面に描く', 0x6D50: '箱の並び', 0xBCB2: '深さの傷',
     0x5A0C: '描く範囲', 0x7834: 0, 0x76EC: 0, 0x7892: 0, 0x8872: 0, 0x88A0: 0, 0x8AF8: 0, 0xBB66: 0, 0xBB32: 0, 0xBB9A: 0, 0xBAFE: 0, 0xBBE8: '倒れて消える', 0xBC2A: '倒れて消える', 0xBC8A: '倒れて消える'}
def scan(a0):
    S, seen, U, N, sub = [(a0, 0)], set(), set(), set(), 0
    while S and len(seen) < 900:
        a, d = S.pop()
        while a not in seen and 0x200 <= a < 0x40000:
            seen.add(a); w = W(a)
            if w == 0x3CBC and 0x1C00 <= W(a + 2) < 0xF000 and d == 0: N.add(W(a + 2))
            i = next(md.disasm(r[a:a + 10], a), None)
            if not i: break
            t = None; m = i.mnemonic.split('.')[0]
            if m in ('bsr', 'jsr', 'jmp', 'bra') or m[0] == 'b' and m not in ('btst', 'bset', 'bclr', 'bchg') or m.startswith('db'):
                o = i.op_str.split(', ')[-1].split('.')[0].replace('(pc)', '')
                if o.startswith('$') and '(' not in o: t = int(o[1:], 16)
                elif m == 'jmp': U.add('表')
            if t is not None:
                if t in T: U.add(T[t]) if T[t] else None
                elif m in ('bsr', 'jsr'): S.append((t, d + 1)) if d < 3 else None
                else: S.append((t, d))
            if m in ('rts', 'rte', 'jmp', 'bra'): break
            a += i.size
    return U, N
Q = sorted({W(a + 2) for a in range(0x1C00, 0x12000, 2) if W(a) in (0x3CBC, 0x30BC, 0x30FC, 0x32BC, 0x34BC, 0x36BC, 0x38BC, 0x3EBC) and 0x1C00 <= W(a + 2) < 0xF000 and W(a + 2) % 2 == 0}); D = {}
while Q:
    a = Q.pop()
    if a not in D: D[a] = scan(a); Q += list(D[a][1])
for a in sorted(D):
    for n in sorted(D[a][1]):
        L, G = D[a][0] - D[n][0], D[n][0] - D[a][0]
        if n != a and (L or G): print('%04X → %04X' % (a, n), '無くなる', ' '.join(sorted(L)) or '—', '｜増える', ' '.join(sorted(G)) or '—')
