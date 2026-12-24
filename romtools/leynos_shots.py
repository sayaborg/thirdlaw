#!/usr/bin/env python3
"""レイノス（MD）の弾の絵を、プログラムの値と実機の状態の VRAM から描く。
弾を作る所は、処理・形の番号・駒の語を続けて書く（move.w #処理,(a0)+ … #形 … #駒。ROM を全部さがした）。形の番号は表 $9A8A（4 バイト：縦のずれ・大きさ・横のずれ）、駒の語は番号と色と返し。描く処理は $1A76・$1ADA（返しは ＋7：1 左右・2 上下）。
表 SHOTS：名前 → (状態, 形, [(駒の語, 返し, 形（無ければ左の形）)…], 1 コマの f 数)。名前の終わりが _dir の物は 16 の向きの絵（下から反時計回り。ほかの物は右向き。向きの表 $2556・絵の表 $7230）。
コマは [ … ] で囲むと、そのコマに重ねる絵の並び（前の物から）。絵は 1 コマ ＝ 高さと同じ幅の正方形を横に並べた 1 枚。弾の点はコマの左上から (半分, 半分−1) px（描く側は src/page.html の shotPut）。
使い方：python3 -W ignore romtools/leynos_shots.py → assets/original/sprites/shots/l*.png。そのあと python3 tools/add_vscene_art.py"""
import os, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
from PIL import Image
import mdgfx
from emu import Emu
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original')
ROM = open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md', 'rb').read()
S8, S2, S4 = 'st_auto8_EB1A', 'st_stage2_play', 'st_stage4_play'
MIS = [(0x8401, 2), (0x83FD, 3), (0x83F9, 3), (0x83F5, 3), (0x83F1, 1), (0x83F5, 1), (0x83F9, 1), (0x83FD, 1), (0x8401, 0), (0x83FD, 0), (0x83F9, 0), (0x83F5, 0), (0x83F1, 0), (0x83F5, 2), (0x83F9, 2), (0x83FD, 2)]
TUR = lambda n: [(n + 8, 2), (n + 4, 3), (n, 1), (n + 4, 1), (n + 8, 0), (n + 4, 0), (n, 0), (n + 4, 2)]
rw = lambda a: ROM[a] << 8 | ROM[a + 1]
DIRS = lambda tab, n, add=0: [(rw(tab + 4 * i) + add, rw(tab + 4 * i + 2)) for i in range(n)]   # 砲台の向きの表 [駒の語, 返し] を n 方位ぶん（下から反時計回り）
W = lambda *ws: [(v, 0) for v in ws]   # 形が同じで、駒の語だけ違うコマ
SHOTS = {
    'l': (S2, 0x25, [(0x8494, 0)], 1), 'lown': (S2, 0x25, [(0x8495, 0)], 1),          # ふつうの弾 $6ED4：敵と、自機・味方
    'lshell': (S2, 0x5E, [(0x82BB, 1)], 1), 'lray': (S8, 0x97, [(0x829C, 2), (0x829C, 0), (0x829C, 0), (0x829C, 0)], 1), 'lrayown': (S8, 0x97, [(0x82BF, 2), (0x82BF, 0), (0x82BF, 0), (0x82BF, 0)], 1),   # 砲弾 $567E、光 $2E3A（$804C & 2 が 0 の f ごとに上下を返す）
    'lgl': (S2, 0x25, [(0x845F, 0)], 1), 'lbz': (S2, 0x25, [(0x8425, 0), (0x8426, 0)], 2), 'lball': (S2, 0x25, [(0x8425, 0)], 1),   # 落ちる弾 $6FBC・$6FE4、BZ $701E と追う弾 $6846（表 $706C）、$680E・$6E80・D-D $72C8
    'ldust': (S2, 0x27, [(0x848F, 0), (0x848B, 0), (0x8487, 0)], 4),   # 足もとの砂ぼこり $6E00（作る所 $E8B4。表 $6E28）
    'lsmoke': (S2, 0x27, [(0x842B, 0), (0x842F, 0), (0x8433, 0)], 4),   # 残骸の煙と小さい爆発 $76EC → $795A（表 $7AEE）
    'lmuz': (S2, 0x27, [(0x8415, 0), (0x8411, 0)], 2), 'lmuzb': (S2, 0x27, [(0x8419, 0)] * 4 + [(0x841D, 0)] * 4 + [(0x8421, 0)] * 3, 1), 'lmuzw': (S2, 0x5B, [(0x82BE, 0), (0x82C2, 0, 0x5C), (0x82CB, 0, 0x5D), (0x82CB, 0, 0x5D)], 4),   # 銃口の光：ふつうの弾 $6D92（作る所 $E9AE）、山なりの弾・BZ・ミサイル $6DB2・$6DD4（$E9CC・$E9EA。表 $6DFA）、脚で歩く敵の砲弾 $56D0（表 $5748・$5750）
    'lraymuz': (S8, 0x93, [(0x8293, 1)] * 4 + [(0x828A, 1)] * 4 + [(0x8281, 1)] * 3, 1), 'lraymuzown': (S8, 0x93, [(0x82B6, 1)] * 4 + [(0x82AD, 1)] * 4 + [(0x82A4, 1)] * 3, 1),   # 光の砲が撃つ時の光の玉 $2E0C（作る所 $A83E・$A80A。残り 11 から 1 まで、残り ÷ 4 を番号に表 $2E34・$2E2E を引く。試作 552）
    'lmeteor': (S2, 0x27, [(0x93F9, 0)], 1),   # 1 面目の始めに降ってくるミサイル $6368（作る所 $632A。駒はミサイルと同じ）
    'larrow': (S2, 0x25, [(0x8493, 0)], 1),   # 艦の扉の矢印（$B25E）。左へ流れる
    'ljetout': (S2, 0x2B, [(0x83DF, 1), (0x83E8, 1)], 2),   # 3 面目のシャトルから打ち出される機体の炎（$219A）
    'lgunland': (S2, 0x27, TUR(0x81D4), 1), 'lgunesc': (S2, 0x27, TUR(0x8124), 1), 'lgunship': ('st_ship_9800', 0x27, TUR(0xC1A8), 1), 'lgunboss': ('st_stage3_play', 0x27, TUR(0xC0DB), 1),   # 艦の砲 $5DB2（絵の表 $4A82・$4C38・$5D92・$5FDA）。コマは 8 方位（下から反時計回り）
    'lguntop': ('st_stage3_play', 0x27, [(0xC0CF, 0), (0xC0CF, 0), (0xC0CF, 0), (0xC0D3, 0), (0xC0D7, 1), (0xC0D3, 1), (0xC0CF, 1), (0xC0CF, 1)], 1),   # 3 面目の番人の上の砲 $5EBE（表 $5FFA。下と斜め下は撃てない向き）
    'lember': ('st_stage3_play', 0x25, [(0x801D + k, 0) for k in range(4)], 4),   # 大気の線より下で燃える物から上がる火の粉 $7A50（作る所 $78E4・$78CE）
    'lcase': ('st_scene6c', 0x25, [(0xC228, 0)], 1),   # せり出す砲が落とす薬莢 $2DFE（作る所 $A71C）
    'lwall': (S2, 0x26, [(0x8437 + 2 * k, 0) for k in range(4)], 4), 'lsplash': (S2, 0xC9, [(0x843F + 2 * k, 0) for k in range(4)], 4), 'lsplashb': (S2, 0xC9, [(0x8447, 0), (0x8447, 0, 0x2D), (0x8453, 0, 0x2E), (0x845B, 0, 0x2F)], 8),   # 弾が地形に当たった火 $7950、水に当たった水しぶき $7950（$7720）と、砲弾・機体の大きい水しぶき $7A10（$779A。表 $7B5E）
    'lboom': (S2, 0x2A, [(0x8460, 0), (0x8469, 0), (0x8472, 0), (0x8496, 0)], 8), 'lplume': (S2, 0x2A, [(0x8460, 0), (0x8469, 0), (0x8469, 0), (0x8472, 0), (0x8472, 0), (0x8472, 0), (0x8472, 0)], 8),   # 爆発の雲 $7A30・$7A24・$7992・$796C（表 $7B24。8 f ごと）と、7b の艦が倒れる間に流れる雲 $79B8（表 $7A0A。16 f ごと）
    'lhm_dir': (S4, 0x28, MIS, 1), 'lpr': (S2, 0x29, [(0x8427, 0), (0x8427, 0), (0x8427, 2), (0x8427, 2)], 1), 'ldc': (S2, 0x28, [(0x8405, 0), (0x8409, 0), (0x840D, 0), (0x8409, 0)], 2), 'lr2': ('st_scene8c', 0x193, [(0x822C, 1), (0x822E, 1)], 2), 'lfloat': ('st_scene4b', 0xBF, [(0xC2E3, 0), (0xC2EB, 0)], 1), 'lfloattop': ('st_scene4b', 0xC0, [(0xC2F3, 0), (0xC2F9, 0), (0xC2FF, 0)], 1),   # 弾ではないが同じ描き方の、浮いて撃つ敵 $2EEA の車体と砲塔（左向き。検証 396.3）
    'lbarrier': ('st_scene8c', 0x191, [(0x8238, 0), (0x8230, 0)], 2), 'lfinal': ('st_scene8c', 0x192, [(0x8208, 0), (0x8200, 0), (0x8204, 0)], 1),   # 8c の障壁 $3D7E（全体の時計の 2 の位で替わる）と、最後の相手 $3DE6（駒の表 $3F6C：座る・立つ・手を上げる）
    # 敵と味方の姿（検証では 1 枚ずつ。左向き。試作 647。どのコマを出すかは src/page.html の表 POSE）
    'lsuit': (S2, 0x30, W(0xC251, 0xC261, 0xC271, 0xC281), 1), 'lsuit2': (S4, 1, W(0xC251, 0xC25D, 0xC269, 0xC275), 1), 'laim': ('st_stage7_play', 1, W(0xC251, 0xC25D, 0xC269, 0xC275), 1),   # 機体 $4E46・$4E8E・$4E6A：歩く 3 枚（値の組の ＋10 の表 $D726・$D736・$D72E）と、宙 1 枚（＋0E）
    'llob': (S2, 0x2A, W(0xC342, 0xC34B, 0xC354), 1), 'llob2': ('st_scene6b', 0x81, W(0xC310, 0xC31C, 0xC328), 1),   # 山なりの弾の機体 $4ED8・$4EF0（表 $D74E・$D756。宙は 1 枚目と同じ）
    'lally': (S2, 1, [[(0xA3D0, 0, 4), (v, 0, 1)] for v in (0xA380, 0xA38C, 0xA398, 0xA3A4)], 1),   # 味方 $40EC・$412E：銃 $A3D0 を重ねる（表 $B0C2）
    'lace': ('st_stage5_play', 0x90, W(0x8200, 0x8220, 0x8210), 1), 'lzgace': ('st_stage7_play', 0x90, W(0xC200, 0xC220, 0xC210), 1),   # 強い機体 $4FCE・$4F08 と、無重力でも動く機体 $50B8：立つ・着地で沈む・宙（$4FB4・$518A）
    'ltwo': ('st_stage3_play', 0x30, W(0xC310, 0xC320), 1),   # 2 発撃つ機体 $599C：横へ動く・止まりぎわ（$59F8）
    'lwalk': (S2, 0, [(0xC29D, 0, k) for k in (0x3D, 0x45, 0x47, 0x49, 0x3F, 0x41, 0x43)], 1), 'lwalk2': ('st_scene6b', 0, [(0xC2D5, 0, k) for k in range(0x103, 0x113)], 1),   # 脚で歩く敵 $544E・$33F0：歩く形（表 $54BC・$349A）と着地の形（$55AE・$35CC）。絵の番号は同じで、部品の置き場だけが変わる
    'lhop': ('st_stage5_play', 0x81, W(0xC358, 0xC364), 1), 'llower': ('st_scene4b', 0xCA, [[(0xC2A2, 0), (0xC275, 0, 1)], (0xC2A2, 0)], 1),   # 跳ねる敵（浮く $3060・跳ねる $3148）、機体を降ろす物（吊っている・降ろしたあと。$330A〜$3328）
    'lflya': ('st_stage5_play', 0x82, W(0xA29D, 0xA2A3), 1), 'lguard': ('st_stage3_play', 0x81, W(0xA29D, 0xA2A9, 0xA2B5), 1), 'lguide': ('st_scene4b', 0x2A, W(0xA285, 0xA28E, 0xA297), 1),   # 飛ぶ味方 $2B1C、護衛 $2916、案内役 $4472
    'lfall': ('st_stage5_play', 0x27, W(0xC245, 0xC249, 0xC24D, 0xC23D), 1), 'lkami': (S2, 0x90, W(0x8200, 0x8220, 0x8210), 1),   # 運ばれてきて落ちる小さい機体 $4EA6・$4EC8（表 $D73E）、2 面目の体当たりの機体 $4F08
    'lturA': ('st_scene6c', 0x27, DIRS(0xD79E, 16), 1), 'lturB': ('st_scene6c', 0x27, DIRS(0xD79E, 16, 0x14), 1), 'lturR': ('st_scene6c', 0x2A, DIRS(0xD7DE, 16), 1),   # 建物の砲台 $63DC・$644E・$65AA：16 方位
    'lturD': ('st_scene6b', 0x27, [(0xC200, 1)] * 2 + DIRS(0x651A + 8, 5) + [(0xC200, 0)], 1),   # 建物の砲台 $64C6：8 方位（下と斜め下は表が 0 ＝ 向かない。真横の絵で埋める）
    'lstrike': ('st_scene6b', 0x18F, W(0x8334), 1),   # まっすぐ飛ぶ味方の戦闘機 $3F76（6b の入口へ飛びこむ）・$404A（5 面目で頭の上を横切る。検証 626.2）
    'lmine': ('st_stage7_play', 0x27, W(0xC348, 0xC34C), 8),   # 機雷 $68A8：全体の時計の 8 の位で替わる
    'lfrag': (S2, 0x25, [(0x8035, 0)], 1), 'lbu': (S2, 0x28, [(0x847B, 0)], 1),   # ミサイル $7070・$2A6C、光 $7290、D-D の子 $7364（表 $7424）、BURST $743C、破片 $68DC
}

def pieces(shape):   # 形の行 [縦のずれ, 大きさ, 横のずれ, 続きがあるか]：続く行は同じ物の次の部品で、駒の番号は前の部品のますの数だけ進む（$1AE2〜$1B7C）
    out, n = [], 0
    while True:
        dy, sz, dx, more = ROM[0x9A8A + 4 * shape:][:4]; sz &= 0x7F; out.append((dy - 256 * (dy > 127), dx - 256 * (dx > 127), (sz >> 2 & 3) + 1, (sz & 3) + 1, n)); n += out[-1][2] * out[-1][3]; shape += 1
        if not more: return out
def frame(P, pal, H, layers):   # layers：重ねる [駒の語, 返し, 形]（前の物から）
    im = Image.new('RGBA', (H, H))
    for v, fl, shape in reversed(layers):
        for q in reversed(pieces(shape)): piece(im, P, pal, v, fl ^ v >> 11 & 3, H, *q)
    return im
def piece(im, P, pal, v, fl, H, dy, dx, w, h, n):
    for tx in range(w):
        for ty in range(h):
            t = mdgfx.tile(P, (v & 0x7FF) + n + tx * h + ty, True)
            for y in range(8):
                for x in range(8):
                    if not t[y, x]: continue
                    X, Y = dx + tx * 8 + x, dy + ty * 8 + y; X, Y = -1 - X if fl & 1 else X, -1 - Y if fl & 2 else Y
                    im.putpixel((H // 2 + X, H // 2 - 1 + Y), (*pal[(v >> 13 & 3) * 16 + t[y, x]], 255))

if __name__ == '__main__':
    e = Emu('l'); out = os.path.join(ROOT, 'sprites', 'shots'); C = {}
    for name, (st, shape, words, hold) in SHOTS.items():
        if st not in C:
            e.load(open(os.path.join(ROOT, 'romdata', 'states', 'leynos', st + '.bin'), 'rb').read()); e.step(); m = e.ram()[0xFF0000]
            C[st] = mdgfx.parse(e.save()), [tuple(((m[0xF980 + 2 * i + 1] << 8 | m[0xF980 + 2 * i]) >> k & 7) * 36 for k in (1, 5, 9)) for i in range(64)]
        rows = [[(v, f, *(q or [shape])) for v, f, *q in (r if isinstance(r, list) else [r])] for r in words]   # コマごとの、重ねる絵
        far = max(q for r in rows for *_, sh in r for dy, dx, w, h, _ in pieces(sh) for d, n in ((dy, h), (dx, w)) for q in (-d, d + 8 * n)); H = next(h for h in (16, 32, 64, 128) if h // 2 > far)   # はみ出さない大きさ（点は半分より 1 px 上）
        fr = [frame(*C[st], H, r) for r in rows for _ in range(hold)]; im = Image.new('RGBA', (H * len(fr), H))
        for i, f in enumerate(fr): im.paste(f, (H * i, 0))
        im.save(os.path.join(out, name + '.png'))
    #  SHIELD を付けた自機の板（$2426：形 $2C・絵 $83DC。右向きは左右を返す。試作 557）
    im = frame(*C[S2], 48, [(0x83DC, 1, 0x2C)]); im.crop(im.getbbox()).save(os.path.join(ROOT, 'sprites', 'leynos', 'player_shield.png'))
    #  自機の噴射の光 $1B92（$804D & 2 で 2 f ごとに替わる 2 枚。体の後ろの下。試作 542）：炎の付け根（絵の左上から (8, 8)）をコマのまん中に置く（描く側が噴射口に合わせて、炎の向きへ回す）
    im = Image.new('RGBA', (48 * 4, 48))
    for i, v in enumerate((0x83DF, 0x83DF, 0x83E8, 0x83E8)): im.paste(frame(*C[S2], 32, [(v, 0, 0x2A)]), (48 * i + 16, 16))
    im.save(os.path.join(out, 'ljet_rot.png'))
