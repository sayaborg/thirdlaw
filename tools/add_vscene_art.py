#!/usr/bin/env python3
"""ヴァルケンの場面 4〜17 の敵の絵を、assets/original/sprites/ から 1 コマずつ選んで assets/original/art.json に足す。
原作の絵。assets/original の外へは出さない。名前は vx_<試作での物の名前>。ページは、この名前の絵があれば四角の代わりに描く。
選び方：いちばん大きいコマの 6 割より大きいもののうち、いちばん多く見たコマ（欠けたコマをさける）。
使い方: python3 tools/add_vscene_art.py [確かめ用の 1 枚の出力先.png]"""
import json, io, base64, sys
from PIL import Image
M = {
    'v7gun': 'scene7/enemy_B880',
    'v11boss': 'scene11/enemy_CE58', 'v12hover': 'scene12/k64', 'v12fly': 'scene12/k6A', 
    'v14ace': 'scene14/enemy_D9CF',
    'v16k78': 'scene16/k78', 'v16mine': 'scene16/k72', 'v16crate': 'scene16/enemy_F868',
    # 試作 109（ヴァルケン解析 53）：前に撮ってあった絵から当てた。v11gun は処理 $82:F71B（対空砲。解析 19 の 11.2）。種類 00（壊せる砲台）の k00 は、会話の顔と火花しか写っていなかったので使わない
    'v11gun': 'scene11/enemy_F71B', 'v12flyE': 'scene12/k6A',
}
PICK = {'v12flyE': 1}; AT = {'v12flyE': (27, 15)}   # v12flyE：機体を落としたあとの、荷の無い絵（コマ 1）。基準点は荷のある絵と同じ（重ねると全部の点が合う。index の 13 は、上へはねた f の 1 拍のずれ）
# 右向きに撮れた絵（検証 395.1）：敵の 1 枚の絵は、向きを返す物なら左向きにそろえて入れる（画面は物の向き face だけで返す。試作 434）。向きが固定の物は、原作の画面のまま入れる
RIGHT = {'v16k78', 'v16mine', 'v11boss'} | {'v14man%d' % k for k in range(6)}
left = lambda name, im: im.transpose(Image.FLIP_LEFT_RIGHT) if name in RIGHT else im
# 会話の顔が重なったコマをさけるための、高さの上限（px）
HMAX = {}
ix = json.load(open('assets/original/sprites/index.json')); art = json.load(open('assets/original/art.json')); picks = []
for k in [k for k in art if k.startswith('vx_') and not k.startswith('vx_l2_')]: del art[k]   # vx_l2_ はレイノス2 の絵（tools/add_leynos2_art.py）。消さない（試作 122〜129 で消していた誤り。解析 64）
# ひな形を物の表に書きこんで、その物の絵だけを集めた 1 枚（/home/claude/work/vcap/injcap.py。炎と水の色を除いた。ヴァルケン解析 54）
# s1ship・s1mate・s7ship・s12ship：面の始まりの艦と味方（romtools/valken_open0.py・valken_open12.py）。〔訂正 試作 496〕前はその 2 本が art.json へ直に書いていて、この道具を回すたびに消えていた（試作 483〜495 は、艦が灰色の四角で出ていた）
FILES = {**{'b30' + a: 'scene7/b30' + b for a, b in (('legn', 'legn'), ('legf', 'legf'), ('torso', 'body'), ('gun', 'gun'), ('hub', 'hub'), ('jet', 'jet'))}, **{k: '../frames/' + k for k in ('s1ship', 's1mate', 's7ship', 's12ship')}, 's1hole': 'scene0/hole', 'vdeck': 'scene5/ship', 'v6suit': 'scene6/suit_1', 'v6mate0': 'scene6/mate_0', 'v6mate1': 'scene6/mate_1', 'vboss': 'scene4/oam_boss_body', 'varm': 'scene4/oam_boss_arm1', 'varmfly': 'scene4/oam_boss_arm0', 'v16big': 'scene16/oam_FBF3', 'v16haz': 'scene16/inj_F7FF', 'v8gun': 'scene8/cap_BAC4', 'v8body': 'scene8/shuttle', **{n: 'scene8/' + n for n in [p + str(k) for p, m in (('v8top', 7), ('v8left', 3), ('v8right', 3)) for k in range(m)]}, 'v10run': 'scene10/bg2_arm', 'v10drift': 'scene10/pin_CAEE', 'v10hole': 'scene10/collapse_after',
    **{'v14man%d' % k: 'scene14/run_D961_%d' % k for k in range(6)}, **{'v6arc%d' % k: 'scene6/fall_D591_%d' % k for k in range(2)}, **{'v6chip%d' % k: 'scene6/fall_D602_%d' % k for k in range(3)}, 'v6flash': 'scene6/fall_D5DA'}   # 試作 119（解析 58）：v10walk は種類 5A（$83:B7EA）
import glob, os
FILES.update({os.path.basename(f)[:-4]: 'suits/' + os.path.basename(f)[:-4] for f in sorted(glob.glob('assets/original/sprites/suits/*.png'))})   # 場面 7・10・12・13 の歩く機体の部品（romtools/valken_suits.py）
FILES.update({'shot_' + os.path.basename(f)[:-4]: 'shots/' + os.path.basename(f)[:-4] for f in sorted(glob.glob('assets/original/sprites/shots/*.png'))})   # 敵の弾（romtools/valken_shots.py）
for name, key in FILES.items():
    im = left(name, Image.open('assets/original/sprites/%s.png' % key).convert('RGBA')); b = io.BytesIO(); im.save(b, 'PNG'); art['vx_' + name] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); picks.append((name, im)); print(name, key, im.size)
# 場面 17 の最後の敵（romtools/valken_giant.py）。続きの絵（腕・砲・光線…の「名前＋番号」）は、絵の左上のずれが組で 1 つになるよう、同じ大きさの紙に置き直す。組の左上は src/vscene.js の G17.off と同じ数
import re
GI = json.load(open('assets/original/sprites/scene17/giant.json')); grp = {}
for n in GI: grp.setdefault(re.sub(r'\d+$', '', n), []).append(n)
for g, ns in grp.items():
    ims = {n: Image.open('assets/original/sprites/scene17/giant_%s.png' % n).convert('RGBA') for n in ns}
    x0, y0 = (min(GI[n][i] for n in ns) for i in (0, 1)); x1, y1 = (max(GI[n][i] + ims[n].size[i] for n in ns) for i in (0, 1))
    for n in ns:
        im = Image.new('RGBA', (x1 - x0, y1 - y0)); im.paste(ims[n], (GI[n][0] - x0, GI[n][1] - y0)); b = io.BytesIO(); im.save(b, 'PNG'); art['vx_v17' + n] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); picks.append(('v17' + n, im))
    print('v17' + g, len(ns), '枚', [x1 - x0, y1 - y0], '左上', [x0, y0])
# 地図の絵の一部として描かれる物（種類 00：処理 $82:F5F5 は絵を出さず、壊れると地図を書きかえる。解析 58）。重ねて四角を描かないよう、透明な 1 px を当てる
for name in ('v7barrel', 'v11bat', 'v8part', 'v17none'):   # v8part：シャトルの部品も BG の一部（解析 58 の 6 章）。v17none：最後の敵の足と胸の部品（体の絵の一部）
    b = io.BytesIO(); Image.new('RGBA', (1, 1), (0, 0, 0, 0)).save(b, 'PNG'); art['vx_' + name] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
# 絵の置き場（試作 496）：画面は「絵のまん中 ＝ 物の位置」で描く。画面から切り出した絵は、まん中が物の位置とは限らない（いちばん違う物で 16 px）ので、index.json の基準点（物の位置）がまん中に来るまで、透明な所を足す。
#  FEET：足もとで置く機体（縦は絵の下の端で合わせるので、横だけ足す）
FEET = {'v14ace'}
from art_place import centered   # 物の位置を絵のまん中に
for name, key in M.items():
    if key not in ix: print('無い', key); continue
    fr = ix[key]['frames']; amax = max(f[2] * f[3] for f in fr); hm = HMAX.get(name); fr = [f for f in fr if not hm or f[3] < hm]; amax = max(f[2] * f[3] for f in fr); c = [f for f in fr if f[2] * f[3] >= 0.6 * amax]; f = max(c, key=lambda f: (f[6], f[2] * f[3]))
    if name in PICK: f = fr[PICK[name]]
    im = Image.open('assets/original/sprites/%s.png' % key).convert('RGBA').crop((f[0], f[1], f[0] + f[2], f[1] + f[3])); ox, oy = AT.get(name, f[4:6])
    im = left(name, centered(im, ox, oy, name in FEET))
    b = io.BytesIO(); im.save(b, 'PNG'); art['vx_' + name] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); picks.append((name, im)); print(name, key, im.size, '見た回数', f[6])
# 自機の色の組が替わる場面（試作 520）：場面 4・5・17（大気圏のそばの戦い）は、自機の色の組 0（手前）と 1（奥の脚）が、どちらも赤い組に替わる（実機の CGRAM）。替えた絵を skin_<場面の表の欄 skin>_<もとの名前> で足す（画面は、あればそちらを描く）
sys.path.insert(0, 'romtools')
from snesgfx import parse2
cols = lambda st, at=128: [tuple((v >> k & 31) * 8 for k in (0, 5, 10)) for v in parse2(open('assets/original/romdata/states/%s.bin' % st, 'rb').read())['cg'][at:at + 32]]
#  自機の武器の絵は、敵の弾にも使うので、自機の分の名前には _me を付ける（敵の弾の色の組は替わらない）
# 場面 16 の終わり近く（試作 559）：景色と物の全部が 3 つの組（flash・fire・ember。romtools/valken_skin16.py）へ替わる。物の絵は、もとの組 12〜15 のうち、絵の色が全部入っている組で引きかえる。地図と奥の絵は、同じ道具が描いた絵を入れる
for k in [k for k in art if k.startswith('skin_')]: del art[k]
ME = ['vx_shot_vvul%d' % k for k in (1, 2, 3)] + sorted(k for k in art if k.startswith('vx_shot_vpu')); BODY = ['torso', 'torsoShield', 'armA', 'armB'] + [p + s for p in ('thigh', 'shin', 'foot') for s in 'nf'] + ME
def reskin(skin, name, A, B, me=0):
    """絵 name の色を、16 色の組 A から同じ番号の B へ引きかえた絵を足す"""
    to = {}; [to.setdefault(tuple(c >> 3 for c in A[i]), B[i]) for i in range(1, 16)]
    im = Image.open(io.BytesIO(base64.b64decode(art[name].split(',')[1]))).convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            c = px[x, y]
            if c[3]: px[x, y] = (*to.get(tuple(v >> 3 for v in c[:3]), c[:3]), c[3])
    b = io.BytesIO(); im.save(b, 'PNG'); art['skin_%s_%s%s' % (skin, name, '_me' * me)] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
group = lambda name: 16 if name in ('thighf', 'shinf', 'footf') else 0
P0 = cols('st_s3_k46'); SK = {k: [tuple(c) for c in v[128:]] for k, v in json.load(open('assets/original/romdata/valken_skin16.json')).items()}
for skin, B in {'red': cols('st_s4_at_1304_920'), **{k: SK[k] for k in ('flash', 'fire', 'ember')}}.items():
    assert any(B[1:])
    for name in BODY: reskin(skin, name, P0[group(name):], B[group(name):], name in ME)
def flat(skin, name, v, me=0):
    """絵 name を、形はそのまま 1 色（赤・緑・青とも v）で塗った絵を足す"""
    im = Image.open(io.BytesIO(base64.b64decode(art[name].split(',')[1]))).convert('RGBA'); b = io.BytesIO(); Image.merge('RGBA', [Image.new('L', im.size, v)] * 3 + [im.getchannel('A')]).save(b, 'PNG'); art['skin_%s_%s%s' % (skin, name, '_me' * me)] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
def inks(name): im = Image.open(io.BytesIO(base64.b64decode(art[name].split(',')[1]))).convert('RGBA'); return {tuple(v >> 3 for v in c[:3]) for _, c in im.getcolors(1 << 20) if c[3]}
for name in ['vx_v16k78', 'vx_v16mine', 'vx_v16crate', 'vx_v16haz'] + sorted(k for k in art if k.startswith('vx_shot_v16')):
    G = [g for g in range(4, 8) if inks(name) <= {tuple(v >> 3 for v in c) for c in SK['main'][16 * g + 1:16 * g + 16]}]
    if not G: print('場面 16 の色の組に無い絵：', name); continue
    for skin in ('flash', 'fire', 'ember'): reskin(skin, name, SK['main'][16 * G[0]:], SK[skin][16 * G[0]:])
for skin in ('flash', 'fire', 'ember'):
    for name, f in (('vs16', 'map'), ('far_v16', 'far')): art['skin_%s_%s' % (skin, name)] = 'data:image/png;base64,' + base64.b64encode(open('assets/original/bg/valken_skin_%s_%s.png' % (skin, f), 'rb').read()).decode()
# 場面 5（大気圏突入）：空と山は白から、母艦の甲板（画面の色の組 7）と自機は赤から始まる。white ＝ 空・甲板・自機とも替わる前、red ＝ 空だけ元の色に着いたあと
DK = lambda st: cols(st, 112); hot, cool = DK('st_s5_play'), DK('st_s5_end'); assert inks('vx_vdeck') <= {tuple(c >> 3 for c in v) for v in cool[1:16]}
for skin in ('red', 'white'): reskin(skin, 'vx_vdeck', cool, hot)
for name in BODY: k = name + '_me' * (name in ME); art['skin_white_' + k] = art['skin_red_' + k]
flat('white', 'far_v05b', 248)
# 場面 6：空を落ちる物が地に着いた時の光（色の台本 $81:878B）：空と山が白、ほかは黒（自機は場面 16 の flash と同じ黒）
for name in ('far_v06', 'far_v06b'): flat('flash', name, 248)
for name in ['vs06', 'far_v06r', 'vx_s1mate'] + sorted(k for k in art if k.startswith(('vx_v6', 'vx_shot_v6'))): flat('flash', name, 0)
# 場面 4：エンジンが壊れた時（色の台本 $85:F458）。どの色の組も白（組 11・15 は替わらないが、この場面の絵は使っていない。実機の CGRAM と照合）
some = lambda *heads: sorted(k for k in art if k.startswith(heads))
for name in ['vs04', 'v04brk', 'far_v04', 'vx_vboss', 'vx_varm', 'vx_varmfly'] + BODY + some('vx_shot_v4', 'vx_shot_v04'): flat('glare', name, 248, name in ME)
# 場面 7：中ボスが倒れた時（$83:9680）。空（組 5）と敵（12〜14）が白、地面（3・4）と、自機と同じ組 8 の物（背負う噴射器・砲台の弾）は黒（自機は場面 16 の flash と同じ黒）
for name in some('far_v07', 'vx_v7', 'vx_shot_v7'): flat('flash', name, 0 if name in ('vx_shot_v7bat', 'vx_shot_v7flak') else 248)
for name in ('vs07', 'v07brk', 'v9pack'): flat('flash', name, 0)
# 場面 10：走る物が出ると奥の景色（組 7）が黒く（shade）、燃えると組 2〜7・13 が白くなる（blaze。$84:EF27・EF56）。自機（8・9）と、組 14 の物（土くず・穴）は替わらない
flat('shade', 'far_v10', 0)
for name in ['vs10', 'far_v10', 'vx_v10run', 'vx_shot_v10wormH'] + some('run_vs10_'): flat('blaze', name, 248)
json.dump(art, open('assets/original/art.json', 'w'))
if len(sys.argv) > 1:
    W = sum(i.width + 4 for _, i in picks); H = max(i.height for _, i in picks); S = Image.new('RGB', (W, H), (60, 40, 80)); x = 0
    for _, i in picks: S.paste(i, (x, 0), i); x += i.width + 4
    S = S.resize((S.width * 2, S.height * 2), Image.NEAREST); S.save(sys.argv[1])
