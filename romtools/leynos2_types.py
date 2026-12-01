"""レイノス2：任務ごとのプログラム（DIR01_4,5,7,8,9,A,B）から、種類ごとの始めの値を読む。
  python3 romtools/leynos2_types.py <ディスクの DIR01 の置き場> [出力の json]
種類の処理（頭の表の 8 番から）の始まりで、物体の第 2 の記録（r11）の +20 に耐久力、+22 にもう 1 つの値を入れている（mov.w 定数,r0 → mov.w r0,@(20,r11)）。
倒れたときに $06032764 を呼ぶ直前の r1（mov #n,r1）は、点（画面の EP）と読める（推定）。"""
import struct, sys, json
MIS = {1: '4', 2: '5', 3: '7', 4: '8', 5: '9', 6: 'A', 7: 'B'}
def scan(path):
    d = open(path, 'rb').read()[4:]; B = 0x060A0000; hdr = struct.unpack('>24I', d[:96]); hs = sorted(h for h in hdr[8:] if h != 0x06034FB8); out = {}
    def w(o): return struct.unpack('>H', d[o:o + 2])[0]
    for n, h in enumerate(hs):
        o = h - B; rec = {}; end = min(len(d) - 2, o + 0x140, (hs[n + 1] - B) if n + 1 < len(hs) else len(d))   # 次の種類の処理の手前まで
        for k in range(o, end, 2):
            op = w(k)
            if op in (0x81BA, 0x81BB) and (w(k - 2) & 0xF000) == 0x9000:      # mov.w r0,@(20|22,r11) の直前が mov.w @(disp,PC),r0
                disp = w(k - 2) & 0xFF; v = w(k - 2 + 4 + disp * 2); rec.setdefault('hp' if op == 0x81BA else 'v22', v)
            if op in (0x81BA, 0x81BB) and (w(k - 2) & 0xFF00) == 0xE000: rec.setdefault('hp' if op == 0x81BA else 'v22', w(k - 2) & 0xFF)
        for k in range(o, min(len(d) - 8, o + 0x400), 2):                      # 倒れたときの点
            if (w(k) & 0xFF00) == 0xE100 and (w(k + 4) & 0xF000) == 0xDE00:
                disp = w(k + 4) & 0xFF; a = ((k + 4 + 4) & ~3) + disp * 4
                if a + 4 <= len(d) and struct.unpack('>I', d[a:a + 4])[0] == 0x06032764: rec.setdefault('pts', w(k) & 0xFF); break
        out['%X' % h] = rec
    return [('%X' % h) for h in hdr], out
if __name__ == '__main__':
    res = {}
    for m, n in MIS.items():
        hdr, t = scan('%s/DIR01_%s.BIN' % (sys.argv[1], n)); res[str(m)] = t
        print('任務 %d：' % m + '、'.join('%d番 %s 耐久力 %s 点 %s' % (hdr.index(h), h[3:], v.get('hp', '?'), v.get('pts', '?')) for h, v in t.items()))
    if len(sys.argv) > 2: json.dump(res, open(sys.argv[2], 'w'))
