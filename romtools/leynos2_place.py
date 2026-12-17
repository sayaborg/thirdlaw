"""レイノス2：任務ごとの配置の表を、任務が始まった瞬間の主記憶（2 MB。上位・下位を入れかえ済み）から取り出す。
python3 romtools/leynos2_place.py <主記憶の写し 1〜7 の置き場> <出力の json>
  置き場には leynos2_begin.py の ram0_m<N>.bin と rampre_m<N>.bin（1 拍前）。組は rampre から読むので、始めに出る物も種類が残る（検証 71 章）。
表の形（本体 $06030A40〜・$06030C78〜。プログラムの読み）：
  組：+0 長 鍵（カメラの横の位置。1/16 px）、+4 語 前の組の大きさ、+6 語 この組の大きさ、+8 から 16 バイトの記録、0 で終わり。
  記録：+0 種類（正：任務のプログラムの頭の表の番号。負：命令。-4 は「出しずみ」）、+1 つづきの空きの数、+2 語 引数（物体の +16 へ）、
        +4・+6 語 使う物体の番号の範囲、+8 長 横、+12 長 縦（1/16 px）。
  現在の組の番地は $0602F95C。"""
import struct, sys, json
def read(r, p=None):
    H = 0x100000; p = p or struct.unpack('>I', r[H + 0x2F95C:H + 0x2F960])[0]; o = p & 0xFFFFF
    for _ in range(4000):
        b = struct.unpack('>H', r[o + 4:o + 6])[0]
        if b == 0 or b > 0x2000: break
        o -= b
    G = []
    for _ in range(4000):
        x, b, f = struct.unpack('>IHH', r[o:o + 8]); recs = []; k = o + 8
        while r[k] != 0 and k < o + 8 + 16 * 64:
            t = struct.unpack('>b', r[k:k + 1])[0]; c = r[k + 1]; pp, s0, s1 = struct.unpack('>HHH', r[k + 2:k + 8]); xx, yy = struct.unpack('>ii', r[k + 8:k + 16])
            recs.append([t, c, pp, s0, s1, xx, yy]); k += 16
        G.append({'addr': '%X' % (0x200000 + o), 'key': x, 'recs': recs})
        if f == 0 or x >= 0x7FFFFFF: break
        o += f
    hdr = ['%X' % v for v in struct.unpack('>24I', r[H + 0xA0000:H + 0xA0060])]
    cam = struct.unpack('>ii', r[H + 0x2F954:H + 0x2F95C]); me = struct.unpack('>HH', r[H + 0x189FE:H + 0x18A00] + r[H + 0x18A02:H + 0x18A04])
    return {'groups': G, 'handlers': hdr, 'cam': cam, 'self': me, 'grav': struct.unpack('>H', r[H + 0x2532C:H + 0x2532E])[0], 'flag': r[H + 0xFB7C2]}
def start(r):
    """区域の頭から、鍵の軸 kax と、たどり始めの鍵 k0（px）を読む（$0602F9D4 の読み。検証 69・71 章）。
    k0＝頭の +4 の 4 バイトの下 28 ビット − 1024。任務 7（$002FFC19＝任務−1 の写し gbr+183 の下 7 ビットが 6）は横を $4000（px 0）で上書きする。"""
    kax = r[0xDC004]; k0 = (struct.unpack('>I', r[0xDC004:0xDC008])[0] & 0x0FFFFFFF) - 1024
    if kax == 0 and r[0xFFC19] & 127 == 6: k0 = 0x4000 // 16 - 1024
    return {'kax': kax, 'k0': k0}
def zone(r, rc):
    """任務の途中で読みこむ区域 1 つ分（検証 66・69 章）：置き場の表（read）に、鍵の軸 kax（$0602F9CD）、たどり始めの鍵 k0、地形の当たりの地図 col を足す。
    r は $0602F9D4 が呼ばれる前の拍の主記憶（区域の頭が変わったあと）。組を処理する前なので、記録の種類が −4（出しずみ）に書きかわっていない。
     表の位置は区域の頭から取る（$002DC000＋頭の 4 バイト＋4。$0602F9D4 が組をたどる所 $0602F95C に書く値）。軸 kax は頭の +4 のバイト（$0602F9D4 が $0602F9CD に写す）。
    k0：置き場の表を読みこむ $0602F9D4 は、区域の頭 $002DC004 の 4 バイトの下 28 ビットを（×16 して）中心の「前の値」（軸が 0 なら $0602F954、1 なら $0602F958）に書く。
     同じ拍のうちに（実：検証 69 章）、組をたどる $06030A3A がこの値から今の中心までの組を処理する（px＝値−1024。任務 7 は書いたあと横を $4000 にする）。
    col：地図 3 枚目（leynos2_col.layer）を rc から読む。rc は読みこみの頼みの手順が終わった（$0602F9CB が 0 に戻った）拍の主記憶。
     区域の読みこみ（$0602F960 の頼みの c＝5・7）は地形の地図も入れかえる。任務 2（c＝5）は地図を置き場の表のあとに読むので、r ではまだ前の地図（実）。"""
    import base64, zlib
    from leynos2_col import layer
    z = read(r, 0x2DC004 + struct.unpack('>I', r[0xDC000:0xDC004])[0]); z.update(start(r))
    w, h, b = layer(rc); z['col'] = {'w': w, 'h': h, 'z': base64.b64encode(zlib.compress(b, 9)).decode()}
    return z
if __name__ == '__main__':
    out = {}
    for m in range(1, 8):
        # 組は表を読みこむ前の拍（rampre。記録の種類が −4 に書きかわっていない。検証 71 章）から、ほかの欄は読みこんだ拍（ram0）から
        q = open('%s/rampre_m%d.bin' % (sys.argv[1], m), 'rb').read(); z = read(open('%s/ram0_m%d.bin' % (sys.argv[1], m), 'rb').read())
        z['groups'] = read(q, 0x2DC004 + struct.unpack('>I', q[0xDC000:0xDC004])[0])['groups']; z.update(start(q)); out[str(m)] = z
    json.dump(out, open(sys.argv[2], 'w'))
    for m in range(1, 8):
        g = out[str(m)]['groups']; print('任務 %d：組 %d、記録 %d' % (m, len(g), sum(len(q['recs']) for q in g)))
