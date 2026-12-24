# レイノス（MD）：奥の背景の面（512×512 px。上下左右につながって繰り返す）を 1 枚に描く。タイルと名前の表は状態ファイルの VRAM、色はプレイ中の RAM（$FFFA80〜）から。
# 使い方：python3 romtools/leynos_far.py [調べる]   出力は assets/original/bg/leynos_s<場面>_far.png だけ。「調べる」を付けると、実機の画面と、送りの式で置いた奥の面が合う点の割合も出す
# 奥の面：4・6・7・8 面目は B 面（A 面が地図）。5 面目は A 面（B 面が地図）。3 面目は B 面の星（地図は無い。使うのは上の 256 px だけで、下は計器の面の名前の表）。1・2 面目は奥の面が無い。地図の空いたますに星がまいてある（下の stars）
#  7a_in は 7 面目の居住区の中（$2024C が入る時に入れかえる街の絵）
# 送りの式（面ごとの処理 $10A84〜$10B88。$8056 が横、$8052 が縦）：tools/make_leynos.py の FAR
#  8c_dark は 8c の一騎打ちの前に替わる絵（$1F028 → $7DC8 が 32 f で書きかえる。飾りの枠に同じ物を置いて作る）
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image
from mdgfx import parse, tile, w16, V0
from emu import Emu
from leynos_bg_all import ram_pal
from leynos_stages import mem, w16 as ram16
D = 'assets/original/romdata/states/leynos/'
ST = {'3': 'st_stage3_play', '7a_in': 'st_s7_last', '4a': 'st_stage4_play', '4b': 'st_scene4b', '4c': 'st_scene4c', '5': 'st_stage5_play', '6a': 'st_stage6_play', '6b': 'st_scene6b', '6c': 'st_scene6c', '7a': 'st_stage7_play', '7b': 'st_scene7b', '8a': 'st_auto8_EB1A', '8b': 'st_auto8_EB2A', '8c': 'st_scene8c', '8c_dark': 'st_scene8c'}
# 海で終わる絵（4a・4b）は、下へ海を続ける：原作は画面の下 48 行が計器の板で、絵の下の端（その下は、上の端の空がくり返す）が見えない。試作はそこも見えるので、海の帯（この行から絵の下の端まで）を 48 行分くり返して足す
SEA, PANEL = {'4a': 480, '4b': 480}, 48
def seaOn(im, y):
    band = im[y:]; return np.concatenate([im, np.concatenate([band] * -(-PANEL // len(band)))[:PANEL]])
def plane(P, base, pal):
    im = np.zeros((512, 512, 4), np.uint8)
    for r in range(64):
        for c in range(64):
            w = w16(P, base + 2 * (r * 64 + c), True); t = tile(P, w & 0x7ff, True)
            if w & 0x800: t = t[:, ::-1]
            if w & 0x1000: t = t[::-1]
            m = t > 0; px = im[r * 8:r * 8 + 8, c * 8:c * 8 + 8]; px[m, :3] = pal[((w >> 13) & 3) * 16 + t[m]]; px[m, 3] = 255
    return im
# 3 面目：地図の縦 1024 までは星（256 px の絵のくり返し）、その下は青い大気（B 面の名前の表を、画面が動くたびに書きかえる。縦は画面と同じだけ動く）。下を押し続け、画面の上端 1024 と 1088 で写してつなぐ（どちらも計器の上の 192 px が中身）。
#  いちばん下（1280）より下は原作では計器に隠れるので、最後の色の帯を PANEL px 続ける
def air3(e, stars):
    out = np.concatenate([stars] * 5 + [np.zeros((PANEL, 512, 4), np.uint8)]); want = [1024, 1088]
    while want:
        e.data.memory.assign(0xFFB044, '|u1', 16); e.step(['DOWN']); y = ram16(mem(e), 0xF098)   # 耐久力を満タンに保つ
        if y < want[0]: continue
        want.pop(0); P = parse(e.save()); y &= ~7; out[y:y + 192] = plane(P, (P['reg'][4] & 7) << 13, np.array(ram_pal(e), np.uint8))[:192]
    out[1280:] = np.concatenate([out[1272:1280]] * (PANEL // 8)); return out
# 1・2 面目の星（プ＋実）：面の見出しの ＋40 が列の表（8 px の列ごとに、下の ＋44 からのずれ）、＋44 が列のデータ。列は下から上へ 8×8 の絵の語が並び、FF nn は nn ます空き（読む所 $3A2C4〜）。
#  地図のますの番号が 0 の所にだけ見える（地図と同じ B 面に、同じ名前の表で書く）。絵は地図と同じ大きさ
SKY = {'1': (0x1FE5A, 'st_ship_9800'), '2': (0x1FE8A, 'st_s2_landed')}
def stars(e, k):
    from leynos_map import W, L
    h, st = SKY[k]; rows, cols = W(h + 2) * 2, W(h + 4) * 2; e.load(open(D + st + '.bin', 'rb').read()); e.run(2)
    P, pal = parse(e.save()), np.array(ram_pal(e), np.uint8); im = np.zeros((rows * 8, cols * 8, 4), np.uint8)
    blk = json.load(open('assets/original/romdata/leynos/stage%s_map.json' % k))['block']
    for c in range(cols):
        a = L(h + 44) + W(L(h + 40) + 2 * c); y = rows - 1
        while y >= 0:
            w = W(a); a += 2
            if w >= 0xFF00: y -= w & 255; continue
            if w and blk[y // 2][c // 2] == 0:
                t = tile(P, w & 0x7ff, True); t = t[:, ::-1] if w & 0x800 else t; t = t[::-1] if w & 0x1000 else t
                m = t > 0; px = im[y * 8:y * 8 + 8, c * 8:c * 8 + 8]; px[m, :3] = pal[((w >> 13) & 3) * 16 + t[m]]; px[m, 3] = 255
            y -= 1
    return im
if __name__ == '__main__':
    e = Emu('l')
    for k in SKY: Image.fromarray(stars(e, k)).save('assets/original/bg/leynos_s%s_far.png' % k, optimize=True)
    for k, st in ST.items():
        e.load(open(D + st + '.bin', 'rb').read()); e.run(2)
        if k == '8c_dark':   # 物の欄：＋$18 数え 0、＋$1A 組の数 $1F、＋$1C 表 $1F2D4、＋$20 横 0・縦 3（$1F028 が書く値）
            a = 0xFFA950; [e.data.memory.assign(a + i, '|u1', v) for i, v in [*enumerate(bytes.fromhex('0000001f0001f2d400000003'), 0x18), (0, 0x7D), (1, 0xC8)]]; e.run(40)
        b = e.save(); P = parse(b); r = P['reg']; assert r[16] == 0x11 and not r[11] & 7
        A, B = (r[2] & 0x38) << 10, (r[4] & 7) << 13; scr = np.array(e.img().convert('RGB')).astype(int); pal = np.array(ram_pal(e), np.uint8); far = A if k == '5' else B
        im = plane(P, far, pal)[:256 if k == '3' else 512]; im = air3(e, im) if k == '3' else im; Image.fromarray(seaOn(im, SEA[k]) if k in SEA else im).save('assets/original/bg/leynos_s%s_far.png' % k)
        if len(sys.argv) > 1:
            hb = (r[13] & 0x3f) << 10; hs = w16(P, hb + (0 if far == A else 2), True); q = V0 + 0x10080 + (0 if far == A else 2); vs = b[q] | b[q + 1] << 8
            H, W = scr.shape[:2]; ys = (np.arange(H) + vs) % len(im); xs = (np.arange(W) - hs) % 512; v = im[ys][:, xs]; same = (np.abs(v[..., :3].astype(int) - scr).max(-1) < 40) & (v[..., 3] > 0)
            print(k, st, 'reg11', r[11], '背景色', pal[r[7] & 63], '塗られた割合 %.2f' % (im[..., 3] > 0).mean(), '画面と合う点（上半分・全体）%.2f %.2f' % (same[:H // 2].mean(), same.mean()), 'hs', (-hs) % 65536, 'vs', vs, '画面', (W, H))
            e.img().save('/tmp/w/far_%s.png' % k)
