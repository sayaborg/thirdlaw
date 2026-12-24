"""検証 588：レイノス2 の任務ごとのプログラムから、耐久（r11＋20）と装甲（r11＋22）を決まった数で書く所を全部拾う（分かれ bra もたどる）。
種類の表（任務の始めの処理）に載る入口と、ほかの物が出す子の入口を分け、types.json の値とも比べる。 python3 l2inits.py [任務]"""
import sys, struct, json
sys.path[:0] = ['tools']; import l2kinds
B = 0x06000000; J = json.load(open('assets/original/romdata/leynos2/types.json')); P = json.load(open('assets/original/romdata/leynos2/place.json'))
def run(d, a):
    """入口 a から、jsr・rts・jmp・条件つきの分かれに着くまでたどる。レジスタ r0 の決まった数だけを追う"""
    W = lambda x: struct.unpack_from('>H', d, x - B)[0]; r = {}; out = {}; n = 0; pend = None
    while n < 90 and B <= a < B + len(d) - 4:
        o = W(a); n += 1; nx = a + 2; reg = o >> 8 & 15
        if o >> 12 == 0xE: v = o & 255; r[reg] = v - 256 if v & 128 else v
        elif o >> 12 == 9: v = W(a + 4 + (o & 255) * 2); r[reg] = v - 65536 if v & 32768 else v
        elif o >> 12 == 0xD: r[reg] = struct.unpack_from('>I', d, (a & ~3) + 4 + (o & 255) * 4 - B)[0]
        elif o & 0xFFF0 == 0x81B0: out.setdefault({10: 'hp', 11: 'ar'}.get(o & 15, o & 15), r.get(0, '読む値'))
        elif o >> 8 in (0x85, 0x84) or o & 0xF00F in (0x6000, 0x6001, 0x6002, 0x6005, 0x000C, 0x000D, 0x000E): r.pop(0 if o >> 8 in (0x85, 0x84) else reg, None)
        elif o & 0xF00F == 0x6003: r[reg] = r.get(o >> 4 & 15)
        elif o >> 12 == 7 and reg in r and isinstance(r[reg], int): v = o & 255; r[reg] += v - 256 if v & 128 else v
        if pend is not None: a = pend; pend = None; continue
        if o >> 12 == 0xA: v = o & 0xFFF; pend = a + 4 + (v - 4096 if v & 2048 else v) * 2
        elif o & 0xF0FF == 0x402B or o == 0x000B: break
        a = nx
    return out
if __name__ == '__main__':
    for m in ([int(sys.argv[1])] if len(sys.argv) > 1 else range(1, 8)):
        d = open('/tmp/l2wram%d.bin' % m, 'rb').read(); N = {int(v, 16) + (0 if len(v) > 7 else 0x6000000): k for (mm, v), k in l2kinds.NAME.items() if mm == m}; H = set()
        for i in range(0xA0000, len(d) - 4, 2):     # 4 バイトの番地として書かれている処理の入口の候補
            if i % 4 == 0:
                v = struct.unpack_from('>I', d, i)[0]
                if B + 0xA0000 <= v < B + 0xB8000 and v % 2 == 0: H.add(v)
        H |= set(N); print('任務', m)
        for h in sorted(H):
            q = run(d, h)
            if 'hp' not in q: continue
            T = {k: v for k, v in (J.get(str(m), {}) or {}).items()} if isinstance(J, dict) else {}
            t = T.get('%X' % h) or T.get('%07X' % h) or T.get('0%X' % h); print('  %08X %-6s 耐久 %s 装甲 %s ｜ types.json %s' % (h, N.get(h, '—'), q['hp'], q.get('ar'), (t.get('hp'), t.get('v22')) if t else '行なし'))
