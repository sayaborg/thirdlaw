"""レイノス2：任務ごとのプログラム（DIR01_4,5,7,8,9,A,B）から、種類ごとの始めの値を読む。
  python3 romtools/leynos2_types.py <ディスクの DIR01 の置き場> [出力の json]
種類の処理（頭の表の 8 番から）の始まりで、物体の第 2 の記録（r11）の +20 に耐久力、+22 にもう 1 つの値を入れている（mov.w 定数,r0 → mov.w r0,@(20,r11)）。
倒れたときに $06032764 を呼ぶ所（敵を倒したとき。解析 38）の r1 が点（EP に 点×GL を足す）、r2 が倒した量（$002FFC01 に足す）（プ）。
  呼ぶ所は、種類の処理から番地の定数をたどって行ける所（ほかの種類の処理の始めでは止める）を全部見る（レイノス2 解析 54）。
  1 つの種類に呼ぶ所が 2 つあるときは、物体の型（r10 の +2。記録の添え値の下 8 ビット）を cmp/eq #k で分けている：'kill' は [型（null はほか全部）, 点, 倒した量] の並び。
  'pts' は型 0 のときの点（前の版の欄。型 0 の行が無いときは最初の行）。
  点と倒した量を物体の欄（r9 の +10・+8）から渡す種類（任務 6 の $060A66C4）は、始めの処理で型（r11 の +1）× 32 の表（主のプログラム BANK00.BIN、$06020000 から）
  から写している：その表の型 0〜16 の行（5〜16 は任務 7 の QZ の砲。検証 586）を 'kill' に入れる。"""
import struct, sys, json
MIS = {1: '4', 2: '5', 3: '7', 4: '8', 5: '9', 6: 'A', 7: 'B'}
def scan(path):
    import os; bank = open(os.path.join(os.path.dirname(path), '..', 'BANK00.BIN'), 'rb').read()
    d = open(path, 'rb').read()[4:]; B = 0x060A0000; hdr = struct.unpack('>24I', d[:96]); hs = sorted(h for h in hdr[8:] if h != 0x06034FB8); out = {}
    def w(o): return struct.unpack('>H', d[o:o + 2])[0]
    def entry(h):                                                               # 入口がすぐ別の種類の処理へ合流するなら（始めの 2 命令のどちらかが bra）、合流の先。緑の艇は色の印だけ立てて灰の艇へ入る（検証 587.1）
        for k in (h - B, h - B + 2):
            if w(k) >> 12 == 0xA: d12 = w(k) & 0xFFF; return B + k + 4 + (d12 - (0x1000 if d12 & 0x800 else 0)) * 2
        return h
    for n, h in enumerate(hs):
        o = h - B; rec = {}; end = min(len(d) - 2, o + 0x140, (hs[n + 1] - B) if n + 1 < len(hs) else len(d))   # 次の種類の処理の手前まで
        for k in range(o, end, 2):
            op = w(k)
            if op in (0x81BA, 0x81BB) and (w(k - 2) & 0xF000) == 0x9000:      # mov.w r0,@(20|22,r11) の直前が mov.w @(disp,PC),r0
                disp = w(k - 2) & 0xFF; v = w(k - 2 + 4 + disp * 2); rec.setdefault('hp' if op == 0x81BA else 'v22', v)
            if op in (0x81BA, 0x81BB) and (w(k - 2) & 0xFF00) == 0xE000: rec.setdefault('hp' if op == 0x81BA else 'v22', w(k - 2) & 0xFF)
        out['%X' % h] = rec
    for h, rows in kills(d, B, set(hs), bank).items():
        out['%X' % h]['kill'] = rows; z = [r for r in rows if r[0] in (0, None)] or rows; out['%X' % h]['pts'] = z[0][1]
    for h in hs:
        t = entry(h); own = max([q for q in hs if q <= t] or [h])
        if t != h and own != h and not out['%X' % h]: out['%X' % h] = dict(out['%X' % own])
    return [('%X' % h) for h in hdr], out
def kills(d, B, hs, bank):
    """倒れたときの呼ぶ所を、種類の処理ごとに [型, 点, 倒した量] で返す。"""
    w = lambda o: struct.unpack('>H', d[o:o + 2])[0]; L = lambda o: struct.unpack('>I', d[o:o + 4])[0]
    refs = {}
    for i in range(0, len(d) - 3, 4):
        v = L(i)
        if B <= v < B + len(d) and v % 2 == 0: refs.setdefault(v, []).append(B + i)
    starts = sorted(set(refs) | hs); so = lambda a: max([x for x in starts if x <= a] or [0])
    def roots(a):
        seen, todo, out = set(), [so(a)], set()
        while todo:
            s = todo.pop()
            if s in seen: continue
            seen.add(s)
            if s in hs: out.add(s); continue
            todo += [so(p) for p in refs.get(s, [])]
        return out
    def reg(o, r):                                                              # 呼ぶ所の手前（遅延の 1 命令を含む）で r に入れた定数
        for b in range(o + 4, o - 26, -2):
            x = w(b)
            if x >> 12 == 0xE and (x >> 8) & 15 == r: return (x & 0xFF) - (256 if x & 0x80 else 0)
            if x >> 12 == 0x9 and (x >> 8) & 15 == r: return w(b + 4 + (x & 0xFF) * 2)
    def variant(o):                                                             # mov.b @(2,r10),r0 → cmp/eq #k,r0 → bf/s（または bf）の分かれ
        for b in range(o, o - 48, -2):
            if w(b) == 0x84A2 and w(b + 2) >> 8 == 0x88 and w(b + 4) >> 8 in (0x8B, 0x8F):
                t = b + 4 + 4 + ((w(b + 4) & 0xFF) - (256 if w(b + 4) & 0x80 else 0)) * 2   # 分かれの行き先
                return w(b + 2) & 0xFF if o < t else None
        return None
    def typetab(o):                                                             # 始めの処理の mov.l #表,r1 → mov.b @(1,r11),r0 → ×32
        for k in range(o, o + 0x100, 2):
            if w(k) >> 8 == 0xD1 and w(k + 2) == 0x84B1 and w(k + 4) == 0x4008 and w(k + 6) == 0x4008 and w(k + 8) == 0x4000:
                return L(((k & ~3) + 4 + (w(k) & 0xFF) * 4)) - 0x06020000
    res = {}
    for o in range(0, len(d) - 6, 2):
        x = w(o)
        if x >> 12 == 0xD:
            a = ((o & ~3) + 4 + (x & 0xFF) * 4)
            if a + 4 <= len(d) and L(a) == 0x06032764:
                r1, r2 = reg(o, 1), reg(o, 2)
                if r1 is None and w(o - 8) == 0x8595 and w(o - 4) == 0x8594:      # mov.w @(10,r9),r0 … mov.w @(8,r9),r0：物体の欄から
                    for h in roots(B + o):
                        t = typetab(h - B)
                        if t is not None: res.setdefault(h, []).extend([v, struct.unpack('>H', bank[t + 32 * v + 2:t + 32 * v + 4])[0], struct.unpack('>H', bank[t + 32 * v:t + 32 * v + 2])[0]] for v in range(17))
                    continue
                for h in roots(B + o): res.setdefault(h, []).append([variant(o), r1, r2])
    return res
if __name__ == '__main__':
    res = {}
    for m, n in MIS.items():
        hdr, t = scan('%s/DIR01_%s.BIN' % (sys.argv[1], n)); res[str(m)] = t
        print('任務 %d：' % m + '、'.join('%d番 %s 耐久力 %s 点 %s 倒した量 %s' % (hdr.index(h), h[3:], v.get('hp', '?'), v.get('pts', '?'), v.get('kill', '?')) for h, v in t.items()))
    if len(sys.argv) > 2: json.dump(res, open(sys.argv[2], 'w'))
