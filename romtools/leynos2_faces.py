"""レイノス2 の会話の台本：話し手の顔の絵と、頁ごとの話し手・文・長さを取り出す（試作 551・606）
  python3 romtools/leynos2_faces.py  → assets/original/sprites/faces/l2_<任務>_<話し手>.png と、text/leynos2_talk.json（文の組 → 会話の番号 → 頁の並び。face 話し手・text 文・f 頁の長さ）
  会話の係 $060336CC：台本は $002DC000 ＋（番号の表 $002DC004）。命令 1 と 9 が話し手（頭の次の 1 バイト）を替え、顔 $002D4000 ＋ 番号 × $840（48×44 px、1 px 1 バイト）を VDP1 へ、色 $002A
  命令 3 と 4 が文の 1 行（次の 4 バイト＝行の絵の番地。頭の次の 1 バイト＝行の長さ px で、1 f に 8 px ずつ左から出る：$06033A30）。4 は出しきったあと、後ろの 2 バイトの f だけ待つ。6 はボタンを待つ、7 は窓を消す、8 は頁の終わり
  行は文字の番号でなく絵：12×16 px の字が 14 個、1 字 24 バイト（縦 1 列が 2 バイト、下のビットが上）。絵から目で読んだ文は text/leynos2_lines.json に絵の照合の値で持つ。まだ読んでいない行があれば、その絵を並べて leynos2_lines_new.png に出す
  文と顔は、任務の途中で読みかわる（DIR03 のファイル。頼みは $0602F960 に番号、$0602F9CA に 2。検証 68・72）：同じ番号の会話でも、区域と試合の相手ごとに文が違う。どの会話をどこから読むかは下の表 PARTS"""
import glob, gzip, hashlib, json, os, struct, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original'); W, H = 48, 44; CELL, COLS = 24, 14
LINES = os.path.join(ROOT, 'text', 'leynos2_lines.json')
key = lambda d: hashlib.md5(d).hexdigest()[:10]
def line_img(d):
    im = Image.new('L', (12 * COLS, 16))
    for x in range(12 * COLS):
        v = d[2 * x] << 8 | d[2 * x + 1]
        for y in range(16): im.putpixel((x, y), 255 * (v >> y & 1))
    return im
def scripts(read, text, new):   # 会話の番号 → 頁の並び。text：行の絵の照合の値 → 文、new：読んでいない行の絵をためる
    n = struct.unpack('>I', read(0x2DC008, 4))[0] // 4 - 1; out = {}   # 表の行の数：いちばん前の台本（番号 2）の手前まで
    for k in range(1, n):
        a = 0x2DC000 + struct.unpack('>I', read(0x2DC004 + 4 * k, 4))[0]; who = None; pages = []; cur, wait, wipe, button = '', 0, 0, False
        while True:
            c = read(a, 4); a += 4
            if c[0] & 0x80: break
            if c[0] in (1, 9): who = c[1]
            elif c[0] in (3, 4):
                d = read(struct.unpack('>I', read(a, 4))[0], CELL * COLS); a += 4; h = key(d); cur += text.get(h, ''); wait += c[2] << 8 | c[3] if c[0] == 4 else 0; wipe += (c[1] + 7) // 8
                if h not in text: new[h] = d
            elif c[0] == 6: button = True
            elif c[0] == 8:   # 頁の終わり。ボタンを待たない頁だけが、決まった長さ f を持つ
                if cur: pages.append({'face': who, 'text': cur, **({'f': wipe + wait} if wait and not button else {})})
                cur, wait, wipe, button = '', 0, 0, False
        if pages: out[k] = pages
    return out
def face(read, n):
    px = read(0x2D4000 + n * W * H, W * H); C = struct.unpack('>64H', read(0x2A1A00 + n * 128, 128)); im = Image.new('RGBA', (W, H))
    im.putdata([(*((C[v & 63] >> s & 31) * 255 // 31 for s in (0, 5, 10)), 255) if v else (0, 0, 0, 0) for v in px]); return im
R = lambda a, b: list(range(a, b + 1))
# 文の組 → [(状態, 読みこませるファイルの番号, 会話の番号)]。組の名前は「任務」か「任務.区域（任務 2・4）か試合（任務 3）の番号」。
#  1 つの会話は、その会話が出る時に読みこまれている物から読む（ほかの物が入っている時は、同じ番地の別の行が見えて文にならない）
B = 'l2_begin_m%d'
PARTS = {'1': [(B % 1, None, R(1, 8) + [11]), (B % 1, 0, [9, 10])], '2': [(B % 2, None, R(1, 7))], '2.1': [('l2_m2_base', None, R(2, 6))],
         '3': [(B % 3, None, R(1, 9))], **{'3.%d' % k: [(B % 3, k, R(1, 9))] for k in R(1, 4)}, '4': [(B % 4, None, R(1, 9))], '4.1': [(B % 4, 6, [5])],
         '5': [(B % 5, None, R(1, 6)), ('l2_m5_zone2', 7, R(7, 12)), ('l2_m5_zone2', 8, R(13, 17))],
         '6': [(B % 6, None, [1, 2]), ('l2_m6_37a4', None, R(3, 8) + [12, 13]), ('l2_m6_lastroom', None, [9, 10, 11])], '7': [(B % 7, None, R(1, 6))]}
def load(e, st, ask):   # 状態を読み、ファイルを読みこませて、下の主記憶の読み手を返す
    e.load(gzip.open(os.path.join(ROOT, 'romdata', 'states', 'leynos2', st + '.st.gz')).read()); e.run(2)
    if ask is not None:
        for k, v in enumerate((0, 0, 0, ask)): e.poke8(0x0602F960 + k, v)
        e.poke8(0x0602F9CA, 2); e.run(12); n = 12
        while e.peek8(0x0602F9CB): e.run(1); n += 1; assert n < 900, 'ファイルを読み終えない'
    m = b''.join(e.peekL16(p).to_bytes(2, 'big') for p in range(0x200000, 0x300000, 2)); return lambda a, n: m[a - 0x200000:a - 0x200000 + n]
if __name__ == '__main__':
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scratch', 'verify'))
    import l2energy as G
    text = json.load(open(LINES, encoding='utf-8')); new = {}; out = {}; faces = {}; dst = os.path.join(ROOT, 'sprites', 'faces')
    for part, src in PARTS.items():
        q = part.split('.')[0]; T = out[part] = {}
        for st, ask, want in src:
            read = load(G.e, st, ask); S = scripts(read, text, new)
            for k in want:
                T[k] = S[k]
                for p in S[k]:   # 顔の番号は枠の番号で、絵はファイルごとに替わる：2 つ目からの絵は、枠の番号に b・c… を付ける
                    im = face(read, p['face']); L = faces.setdefault((q, p['face']), []); i = next((i for i, o in enumerate(L) if o.tobytes() == im.tobytes()), len(L))
                    if i == len(L): L.append(im)
                    p['face'] = '%d%s' % (p['face'], ' bcdefgh'[i].strip())
    for f in glob.glob(os.path.join(dst, 'l2_*.png')): os.remove(f)
    for (q, n), L in faces.items():
        for i, im in enumerate(L): im.save(os.path.join(dst, 'l2_%s_%d%s.png' % (q, n, ' bcdefgh'[i].strip())))
    out['brief'] = {n: [{'face': '', 'text': q} for q in P] for n, P in json.load(open(os.path.join(ROOT, 'text', 'leynos2_brief.json'), encoding='utf-8')).items()}   # 任務の説明の画面の文（題と段落。leynos2_brief.py）
    json.dump(out, open(os.path.join(ROOT, 'text', 'leynos2_talk.json'), 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
    print('会話', sum(map(len, out.values())), '頁', sum(len(v) for T in out.values() for v in T.values()), '顔', sum(map(len, faces.values())), '読んでいない行', len(new))
    if new:
        im = Image.new('L', (12 * COLS, 18 * len(new)), 40)
        for i, d in enumerate(new.values()): im.paste(line_img(d), (0, 18 * i))
        im.save('leynos2_lines_new.png')
