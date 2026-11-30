"""レイノス2：地形の当たりの地図を、任務が始まった瞬間の主記憶（leynos2_begin.py の ram0_m<N>.bin）から取り出す。
  python3 romtools/leynos2_col.py <主記憶の写しの置き場> <出力の json>
持ち方（解析 13）：$0602F968 から番地が 6 つ（地図 3 枚ぶんの「かたまりの並び」と「かたまりの中身」）、$0602F9AC から 3 枚ぶんの大きさ（かたまりの数。横・縦）。
 かたまり 1 つは 0x800 バイト＝32×32 ます（1 ます 16 px、2 バイト）。3 枚目が当たり：上のバイトが形、下のバイトが材質（01・03・05・06）。0x8080 は空き。
 地図の座標は（自機の位置＋1024）を地図の大きさで割った余り（端でくり返す）。"""
import struct, sys, json, zlib, base64
def layer(r, k=2):
    H = 0x100000; P = struct.unpack('>6I', r[H + 0x2F968:H + 0x2F980]); dims = struct.unpack('>6H', r[H + 0x2F9AC:H + 0x2F9B8])
    w, h = dims[2 * k], dims[2 * k + 1]; mp = r[P[k] & 0xFFFFF:(P[k] & 0xFFFFF) + w * h]; base = P[3 + k] & 0xFFFFF; out = b''
    for by in range(h):
        for ty in range(32):
            for bx in range(w): o = base + mp[by * w + bx] * 0x800 + ty * 64; out += r[o:o + 64]
    return w * 32, h * 32, out
if __name__ == '__main__':
    res = {}
    for m in range(1, 8):
        w, h, b = layer(open('%s/ram0_m%d.bin' % (sys.argv[1], m), 'rb').read()); res[str(m)] = {'w': w, 'h': h, 'z': base64.b64encode(zlib.compress(b, 9)).decode()}
        print('任務 %d：%d×%d ます、空きでないます %d' % (m, w, h, sum(1 for i in range(0, len(b), 2) if b[i:i + 2] != b'\x80\x80')))
    json.dump(res, open(sys.argv[2], 'w'))
