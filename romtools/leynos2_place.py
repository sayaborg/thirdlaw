"""レイノス2：任務ごとの配置の表を、任務が始まった瞬間の主記憶（2 MB。上位・下位を入れかえ済み）から取り出す。
python3 romtools/leynos2_place.py <主記憶の写し 1〜7 の置き場> <出力の json>
表の形（本体 $06030A40〜・$06030C78〜。プログラムの読み）：
  組：+0 長 鍵（カメラの横の位置。1/16 px）、+4 語 前の組の大きさ、+6 語 この組の大きさ、+8 から 16 バイトの記録、0 で終わり。
  記録：+0 種類（正：任務のプログラムの頭の表の番号。負：命令。-4 は「出しずみ」）、+1 つづきの空きの数、+2 語 引数（物体の +16 へ）、
        +4・+6 語 使う物体の番号の範囲、+8 長 横、+12 長 縦（1/16 px）。
  現在の組の番地は $0602F95C。"""
import struct, sys, json
def read(r):
    H = 0x100000; p = struct.unpack('>I', r[H + 0x2F95C:H + 0x2F960])[0]; o = p & 0xFFFFF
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
if __name__ == '__main__':
    out = {}
    for m in range(1, 8): out[str(m)] = read(open('%s/ram0_m%d.bin' % (sys.argv[1], m), 'rb').read())
    json.dump(out, open(sys.argv[2], 'w'))
    for m in range(1, 8):
        g = out[str(m)]['groups']; print('任務 %d：組 %d、記録 %d' % (m, len(g), sum(len(q['recs']) for q in g)))
