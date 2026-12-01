"""レイノス2：任務を「敵を撃って倒す」進め方で進め、指定した種類（最後の敵など）が出たら、その絵を集める（/tmp/l2spr_acc.pkl に足す）。
  python3 romtools/leynos2_hunt.py <任務> <種類の始めの番地(16進)> <状態ファイル> [フレーム数]
進め方（実機の決まりは変えずに、自機の側だけを動かす）：
 - 自機の耐久力を毎フレーム戻す。
 - 30 フレームごとに、いちばん近い敵（処理が $060A…、耐久力 1〜20000。耐久力 30000 の付属物は除く）の耐久力を 1 にし、自機をその敵の 80 px 左（同じ高さ）へ運んで、右を向いて撃つ。
   耐久力を 0 に書くと「倒れた」扱いにならず進行が止まる（解析 15）ので、1 にして弾を当てて倒す。
 - 敵がいないときは右へ進み、会話はボタン C で送る。
 - 画面の外へ逃げた敵（＋04 が 0）は、敵の数え（$06032900 は ＋28 が正の物を数える）から外す（＋28 を 0 に書く）。
 - 目当ての種類が出たら、倒さずに、その敵の 120 px 左に自機を置いて 60 コマ集め、そのあと倒す。"""
import sys, os, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
import leynos2_sprites as S
D = '/home/claude/rom/saturn_save/'
m = int(sys.argv[1]); a0 = int(sys.argv[2], 16); N = int(sys.argv[4]) if len(sys.argv) > 4 else 20000
# 5 つ目の引数 L：敵がいないときは左へ進む（任務 5 は右の端のあと左へもどる作り：$060379FC はカメラの横が 7504 より左で次へ。解析 18 の 14 章）
FREE = len(sys.argv) > 6 and sys.argv[6] == 'free'      # 6 つ目の引数 free：横は動ける範囲を気にせず運ぶ（任務 5 の宇宙で、範囲の外の敵が残ったとき）
GO, BACK = ('LEFT', 'RIGHT') if len(sys.argv) > 5 and sys.argv[5] == 'L' else ('RIGHT', 'LEFT')
acc = S.Acc(); acc.cnt, acc.votes, acc.keep = pickle.load(open('/tmp/l2spr_acc.pkl', 'rb'))
e = Sat(); e.run(2); e.load(open(D + sys.argv[3], 'rb').read()); e.run(1)
def L(a): return (e.peek16(a) << 16) | e.peek16(a + 2)
def W32(a, v):
    for i in range(4): e.poke8(a + i, (v >> (24 - 8 * i)) & 255)
def objs():
    out = []
    for n in range(81, 113):
        a = 0x06018824 + n * 120; h = L(a + 4) or L(a); hp = e.peek16(a + 0x1C)     # ＋04 が 0 でも ＋00 が動いていれば生きている（画面の外へ出た敵。任務 5 で見た）
        # ＋00 が本体の処理のこともある（任務 1 の最後の敵）
        if ((L(a) >> 16) == 0x060A or (L(a + 4) >> 16) == 0x060A) and (h >> 16) == 0x060A and 0 < hp <= 20000: out.append((n, h, hp, (e.peek16(a + 0x20) - 0x4000) / 16, (e.peek16(a + 0x22) - 0x4000) / 16, L(a + 4) != 0))
    return out
got = 0; tgt = None; t = 0; facing = 0; idle = 0
for t in range(N):
    e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC); keys = []
    o = objs(); boss = [x for x in o if 0 <= x[1] - a0 < 0x400 and x[5]]
    if t % 30 == 0:
        if boss and got < 60: tgt = boss[0]; dx = -120
        elif [x for x in o if x[5] and abs(x[3]) < 400 and abs(x[4]) < 300]: tgt = min([x for x in o if x[5] and abs(x[3]) < 400 and abs(x[4]) < 300], key=lambda x: abs(x[3]) + abs(x[4])); dx = -80      # 遠い敵（位置が更新されていないことがある）と、画面の外へ逃げた敵（＋04 が 0）へは運ばない      # 画面の外へ出た敵（＋04 が 0）は位置が古いので運ばない
        else: tgt = None
        if tgt:
            idle = 0
            if not (boss and got < 60): e.poke8(0x06018824 + tgt[0] * 120 + 0x1C, 0); e.poke8(0x06018824 + tgt[0] * 120 + 0x1D, 1)
            px, py = L(0x060189FC), L(0x06018A00); lim = [L(0x060202E0 + k * 4) - 1024 * 16 for k in range(4)]      # 動ける範囲（左・右・上・下）の中に運ぶ
            nx = px + int((tgt[3] + dx) * 16) if FREE else min(max(px + int((tgt[3] + dx) * 16), lim[0] + 16 * 16), lim[1] - 16 * 16); ny = min(max(py + int(tgt[4] * 16), lim[2] + 16 * 16), lim[3] - 16 * 16)
            W32(0x060189FC, nx & 0xFFFFFFFF); W32(0x06018A00, ny & 0xFFFFFFFF); facing = 6
    # 画面の外へ逃げて ＋04 が 0 のまま残る敵（位置が古く、運べない）は、敵の数え（$06032900：＋28 が正の物を数える）から外す。絵を取るための手で、原作の決まりではない
    if t % 30 == 15:
        for x in o:
            if not x[5] or (idle > 900 and (abs(x[3]) >= 400 or abs(x[4]) >= 300)):      # 900 f 敵へ運べないとき、遠くで止まっている敵も数えから外す（＋04 も 0 に）
                if x[5]:
                    for i in range(4): e.poke8(0x06018824 + x[0] * 120 + 4 + i, 0)
                a = 0x06018824 + x[0] * 120
                for i in range(4): e.poke8(a + 0x28 + i, 0)
    if facing > 0: facing -= 1; keys.append('RIGHT')
    elif not tgt: idle += 1; keys.append(GO if idle < 600 or (idle // 300) % 2 == 0 else BACK)      # 右の端で止まると進まないことがある（任務 5）。しばらく敵がいなければ左右に動く
    if t % 8 < 4: keys.append('B')
    if t % 240 < 8: keys.append('C')
    e.step(keys)
    if boss and got < 60 and t % 6 == 0:
        acc.add(m, e.save(), 'hunt%d+%d' % (m, t)); got += 1
        if got == 1: open(D + 'l2_boss_m%d.st' % m, 'wb').write(e.save()); print('目当ての種類が出た t', t, '%08X' % boss[0][1], '耐久力', boss[0][2], flush=True)
    if t % 1500 == 0: print('t', t, '自機 x', L(0x060189FC) // 16, '敵', len(o), '会話 %02X' % e.peek8(0x06018A58), 'idle', idle, [(n, '%08X' % h, hp, int(x), int(y), v) for n, h, hp, x, y, v in o][:5], flush=True)
    if got >= 60 and not boss: print('倒した t', t); break
print('集めたコマ', got); e.img().save('/tmp/hunt_m%d.png' % m)
pickle.dump((acc.cnt, acc.votes, acc.keep), open('/tmp/l2spr_acc.pkl', 'wb'))
