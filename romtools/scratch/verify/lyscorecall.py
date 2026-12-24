# レイノス：物の処理（と、そこから移る処理）が、倒れた時に得点へ足す処理（$BBBC・$BBC4・$BBE8・$BC2A・$BC54・$BC8A）を呼ぶか、点の欄 ＋$18 を書きかえるかを、命令をたどって見る（検証 645 章）。使い方：python3 lyscorecall.py 処理の番地[,…]
import sys, re, capstone, struct
R = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read(); C = capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_BIG_ENDIAN | capstone.CS_MODE_M68K_000)
SC = {0xBBB4, 0xBBBC, 0xBBC4, 0xBBE8, 0xBC2A, 0xBC54, 0xBC8A}
def ins(a): return next(C.disasm(R[a:a + 10], a), None)
def walk(h):
    todo, seen, hit, pts, st = [h], set(), {}, [], []
    while todo and len(seen) < 6000:
        a = todo.pop()
        while a not in seen and 0x200 < a < 0x20000:
            seen.add(a); i = ins(a)
            if not i: break
            m, o = i.mnemonic.split('.')[0], i.op_str; t = re.search(r'\$([0-9a-f]+)(?:\.[wl])?$', o); w = struct.unpack_from('>H', R, a)[0]
            if w == 0x3CBC: n = struct.unpack_from('>H', R, a + 2)[0]; st.append('%X' % n); todo.append(n)
            if w == 0x3D7C and R[a + 4:a + 6] == b'\0\x18': pts.append('%X:%X' % (a, struct.unpack_from('>H', R, a + 2)[0]))
            br = m in ('bsr', 'jsr', 'bra', 'jmp') or m[0] == 'b' and len(m) == 3 and m not in ('bra',) or m.startswith('db')
            if br and t and '(' not in o:
                d = int(t.group(1), 16)
                if d in SC: hit.setdefault('%X' % d, '%X' % a)
                else: todo.append(d)
            if m in ('rts', 'rte', 'jmp', 'bra'): break
            a += i.size
    return hit, pts, st
for h in sys.argv[1].split(','):
    q, p, s = walk(int(h, 16)); print(h, '得点へ足す', ' '.join(k + '（' + v + '）' for k, v in q.items() if k != 'BBC4') or 'なし', '| 点を書きかえる', ' '.join(p) or '-', '| 移る処理', ' '.join(dict.fromkeys(s)))
