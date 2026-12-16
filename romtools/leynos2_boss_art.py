"""レイノス2：最後の敵の絵を取る（解析 18 の 15 章）。
最後の敵を物体の表に直接出す（任務 5 の $06037B4C〜 と同じ書き方。物体 81 に、任務の種類の表 $060A0000 の番号の種類を入れる）か、
すでにいる最後の敵のそばへ自機を運び、画面に入ったところで、ふだんの色の組（自機・計器・文字）を除いた、いちばん大きいまとまりを描く。
  python3 romtools/leynos2_boss_art.py <任務> <種類の始めの番地(16進)> <状態ファイル> [spawn]
出力：assets/original/sprites/leynos2/m<任務>_boss_<番地>.png（原作の絵）"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
from leynos2_vdp1 import parse
from leynos2_sprites import quads, clusters, zoom, draw
D = '/home/claude/rom/saturn_save/'; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'sprites', 'leynos2')
m = int(sys.argv[1]); a0 = int(sys.argv[2], 16); spawn = len(sys.argv) > 4 and sys.argv[4] == 'spawn'
e = Sat(); e.run(2); e.load(open(D + sys.argv[3], 'rb').read()); e.run(1)
def L(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def W32(a, v):
    for i in range(4): e.poke8(a + i, (v >> (24 - 8 * i)) & 255)
def W16(a, v): e.poke8(a, (v >> 8) & 255); e.poke8(a + 1, v & 255)
# 最後の敵が画面の外にいるときは、20 フレームごとに自機をその 120 px 左へ運ぶ（出した物が自分で地図の決まった所へ行く種類がある）
if spawn:
    tbl = [L(0x060A0000 + i * 4) for i in range(24)]; r1 = 0x0601ADF8
    W32(r1 + 32, 0); W32(r1 + 44 + 32, 0); W16(r1 + 44 + 24, 0x4000 + 120 * 16); W16(r1 + 44 + 26, 0x4000); W16(r1 + 16, 1); W32(r1 + 40, tbl[tbl.index(a0)])
# 環境変数 TALK＝n：会話の番号（$06018A58）に n を書いてから始める（任務 1 の最後の敵 $060A4924 は会話 8 番を待つ。解析 19）
# 環境変数 RANGE＝16 進：種類の処理の番地の幅（始めの処理から別の処理へ移る種類。ふだんは 0x400）
if os.environ.get('TALK'): e.poke8(0x06018A58, int(os.environ['TALK']))
RG = int(os.environ.get('RANGE', '400'), 16)
COMMON = {0x40, 0x41, 0x45, 0x83, 0x88}; best = None
for t in range(int(os.environ.get('FR', '400'))):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); boss = None
    # 環境変数 PIN＝物体の番号：60 フレーム目に、その物体の位置を自機の右 100 px に書く（画面の外で待ったまま動かない種類。任務 1 の $060A4924）
    if os.environ.get('PIN') and t == 60: pa = 0x06018824 + int(os.environ['PIN']) * 120; W16(pa + 0x20, 0x4000 + 100 * 16); W16(pa + 0x22, 0x4000)
    for n in range(81, 113):
        a = 0x06018824 + n * 120; h = L(a + 4)
        if os.environ.get('OBJ') and n != int(os.environ['OBJ']): continue
        if (0 <= h - a0 < RG or 0 <= L(a) - a0 < RG) and e.peek16(a + 0x1C) > 0: boss = (n, (e.peek16(a + 0x20) - 0x4000) / 16, (e.peek16(a + 0x22) - 0x4000) / 16)
    if boss and t % 20 == 0 and (abs(boss[1]) > 120 or abs(boss[2]) > 60):
        W32(0x060189FC, (L(0x060189FC) + int((boss[1] - 120) * 16)) & 0xFFFFFFFF); W32(0x06018A00, (L(0x06018A00) + int(boss[2] * 16)) & 0xFFFFFFFF)
    if os.environ.get("DBG") and t % 50 == 0: print(t, boss)
    e.step(["RIGHT"] if t % 40 < 3 else [])
    if boss and abs(boss[1]) < 150 and abs(boss[2]) < 90 and t % 5 == 0:
        v1, v2, cr = parse(e.save()); qs = quads(v1); z = zoom(qs)
        # 画面の中の最後の敵の位置：自機（画面の中心とみなす所）からの相対位置×倍率。自機の絵（色の組 45）の中心を自機の位置とする
        me = [it for it in qs if (it[0]['colr'] >> 7) == 0x45]
        if not me: continue
        mx = sum((it[2][0] + it[2][2]) / 2 for it in me) / len(me); my = sum((it[2][1] + it[2][3]) / 2 for it in me) / len(me); bx, by = mx + z * boss[1], my + z * boss[2]
        # 色の組ごとに分けてまとめ、最後の敵の位置にいちばん近いまとまり（1 つの色の組だけ）
        cand = []
        for pal in set(it[0]['colr'] >> 7 for it in qs):
            if pal < 0x40 or pal in COMMON: continue
            for cl in clusters([it for it in qs if (it[0]['colr'] >> 7) == pal and it[0]['w'] * it[0]['h'] >= 64], 3):
                cx = (min(q[2][0] for q in cl) + max(q[2][2] for q in cl)) / 2; cy = (min(q[2][1] for q in cl) + max(q[2][3] for q in cl)) / 2; cand.append((abs(cx - bx) + abs(cy - by), cl))
        if cand:
            d, cl = min(cand, key=lambda c: c[0])
            if d < 60 and (best is None or len(cl) > best[0]): best = (len(cl), cl, v1, cr, z, t)
if best:
    im = draw(best[1], best[2], best[3], best[4]); im = im.crop(im.getbbox()); name = 'm%d_boss_%07X' % (m, a0); im.save(os.path.join(OUT, name + '.png'))
    ix = json.load(open(os.path.join(OUT, 'index.json'))); ix[name] = dict(size=im.size, parts=best[0], scale=round(best[4], 3), seen=1, votes={}, state='%s +%d f%s' % (sys.argv[3], best[5], '（物体の表に直接出した）' if spawn else '')); json.dump(ix, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
    print(name, im.size, '部品', best[0])
else: print('最後の敵が画面に入らなかった')
