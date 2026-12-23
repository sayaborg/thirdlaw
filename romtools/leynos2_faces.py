"""レイノス2 の会話の、話し手の顔の絵を取り出す（試作 551）
  python3 romtools/leynos2_faces.py <任務 1〜7>  → assets/original/sprites/faces/l2_<任務>_<話し手の番号>.png と、text/leynos2_talk.json の行（任務の会話の番号ごとの、話し手の順）
  会話の係 $060336CC：台本は $002DC000 ＋（番号の表 $002DC004）。命令 1 と 9 が話し手（頭の次の 1 バイト）を替え、顔 $002D4000 ＋ 番号 × $840（48×44 px、1 px 1 バイト）を VDP1 へ、色 $002A1A00 ＋ 番号 × $80（64 色）を CRAM へ写す（$060338D8）。命令 3・4 が文、2 が閉じる、6 がボタン待ち、FF が終わり。プ＋実（7 任務の始めの状態の主記憶）。
  1 つの過程に土星は 1 つなので、任務ごとに 1 回呼ぶ。"""
import json, os, struct, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original'); W, H = 48, 44
def scripts(read):
    n = struct.unpack('>I', read(0x2DC008, 4))[0] // 4 - 1; out = {}   # 表の行の数：いちばん前の台本（番号 2）の手前まで
    for k in range(1, n):
        a = 0x2DC000 + struct.unpack('>I', read(0x2DC004 + 4 * k, 4))[0]; who = []
        while True:
            c = read(a, 4); a += 4
            if c[0] & 0x80: break
            if c[0] in (1, 9): who.append(c[1])
            if c[0] in (3, 4): a += 4
        if who: out[k] = who
    return out
def face(read, n):
    px = read(0x2D4000 + n * W * H, W * H); C = struct.unpack('>64H', read(0x2A1A00 + n * 128, 128)); im = Image.new('RGBA', (W, H))
    im.putdata([(*((C[v & 63] >> s & 31) * 255 // 31 for s in (0, 5, 10)), 255) if v else (0, 0, 0, 0) for v in px]); return im
if __name__ == '__main__':
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify'))
    import l2energy as G
    q = int(sys.argv[1]); e = G.e; e.load(open('/home/claude/rom/saturn_save/l2_begin_m%d.st' % q, 'rb').read())
    read = lambda a, n: b''.join(e.peekL16(p).to_bytes(2, 'big') for p in range(a, a + n, 2))
    T = scripts(read); dst = os.path.join(ROOT, 'sprites', 'faces'); os.makedirs(dst, exist_ok=True); ids = sorted({n for v in T.values() for n in v})
    for n in ids: face(read, n).save(os.path.join(dst, 'l2_%d_%d.png' % (q, n)))
    p = os.path.join(ROOT, 'text', 'leynos2_talk.json'); J = json.load(open(p)) if os.path.exists(p) else {}
    J[str(q)] = T; json.dump({k: J[k] for k in sorted(J)}, open(p, 'w'), separators=(',', ':')); print('任務', q, '顔', *ids, '　会話', T)
