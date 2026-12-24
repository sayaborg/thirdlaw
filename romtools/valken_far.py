"""ヴァルケン：奥の景色（BG2 の面）の絵を、場面ごとに 1 枚（横 512 か 256・縦 256 px）取り出す。
BG2 の何も無い所は、画面の行ごとの空の色（HDMA が 1 行ずつ変える。面でなく画面に付く）が見えるので、実機の画面からその行の色を拾って塗る。
送りの割合は tools/make_valken_scenes.py の VFAR（$86:E8B5〜$86:EC7A の係と、行ごとの送りの表 $7E:1EC6〜：[画面の行, 横, 縦] の帯）。
使い方: python3 romtools/valken_far.py → assets/original/bg/valken_far_<場面>.png"""
import os, sys, struct
from collections import Counter
import numpy as np
from PIL import Image
import emu
from bg import bgmap, regs, blocks

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', 'assets', 'original')
# 面の絵が動かない場面 → [状態ファイル, 進める f, 絵の幅, 手前の岩の始めの行（あれば。奥の景色から抜く。岩は手前の面 06r：下の ship）]。06b は空を落ちる物が光ったあと（噴煙が立つ）
FROM = {'04': ('st_s4_at_1208_1288', 5, 256), '06': ('st_s6_start', 700, 256, 167), '06b': ('st_s6_late', 5, 256, 167), '07': ('st_s7_x', 60, 512), '08': ('st_sc07_after', 5, 512), '09': ('st_sc09_late', 5, 512), '11': ('st_sc11_play', 5, 512),
        '13': ('st_sc0d_11', 30, 512), '15': ('st_sc15_s15', 330, 256), '16': ('st_sc10_11', 5, 512)}

def bands(r):
    """行ごとの送りの表：[始めの行, 横, 縦] の一覧（始めは面の送り $01C4・$01C6。＋1 行ずれは無視）"""
    u = lambda a: r[a] | r[a + 1] << 8; out = [(0, u(0x1C4), u(0x1C6))]
    if u(0x1A8): out += [(u(0x1ECA + 10 * k), u(0x1ECC + 10 * k), u(0x1ECE + 10 * k)) for k in range(u(0x1EC6))]
    return out

W = lambda e, a, v: [e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255) for i in (0, 1)]
U = lambda r, a: r[a] | r[a + 1] << 8
S = lambda v: v - 65536 if v > 32767 else v

def seen(e, r):
    """今の画面の、奥の面の（色のある点, 空の点）。空の点は手前の面の絵が無い所だけ（物が重なった点は数の多さで落とす）"""
    st = e.save(); img = bgmap(st, 1)[0]; fore, _, r0 = bgmap(st, 0)[:3]; bs = bands(r); pic = np.zeros((224, 256, 4), np.uint8); sky = np.zeros((224, 256), bool)
    for y in range(224):
        _, h, v = [b for b in bs if b[0] <= y][-1]
        pic[y] = img[(y + v + 1) % img.shape[0], (np.arange(256) + h) % img.shape[1]]
        sky[y] = (pic[y, :, 3] == 0) & (fore[(y + r0['v'] + 1) % fore.shape[0], (np.arange(256) + r0['h']) % fore.shape[1], 3] == 0)
    return img, pic, sky, np.array(e.img().convert('RGB')), bs

def sky_rows(count, n, least=40):
    """行ごとの空の色：いちばん多い色を、上下 4 行との中央の値にならす（体力の表示の線を落とす）。画面の上 8 行は映らないので使わない"""
    rows = {y: c.most_common(1)[0][0] for y, c in count.items() if sum(c.values()) > least}
    if not rows: return np.zeros((n, 3), np.uint8)
    near = lambda y: [rows[k] for k in sorted(rows, key=lambda k: abs(k - y))[:9]]
    return np.array([np.median(np.array(near(y)), axis=0) if y in rows else near(y)[0] for y in range(n)], np.uint8)

def save(name, pic, sky, had=None):
    """pic（色のある点）の後ろに、行ごとの空の色を塗って書く。黒い空は塗らず、透明のままにする：画面は黒の上に描くので見た目は同じで、奥の星（page.html の grainsPut）がそこにだけ見える（試作 547）"""
    if sky is None: Image.fromarray(pic).save(os.path.join(ROOT, 'bg', 'valken_far_%s.png' % name), optimize=True); print(name, pic.shape); return   # 空は別の絵（glow）
    out = np.repeat(sky[:, None], pic.shape[1], 1); m = pic[..., 3] > 0; out[m] = pic[m][:, :3]
    if had is not None:
        ok = np.flatnonzero(had)
        for y in np.flatnonzero(~had): out[y] = out[ok[np.argmin(abs(ok - y))]]   # 一度も見えなかった行は、いちばん近い見えた行
    al = np.where(m | out.any(-1), 255, 0).astype(np.uint8)
    Image.fromarray(out if al.all() else np.dstack([out, al])).save(os.path.join(ROOT, 'bg', 'valken_far_%s.png' % name), optimize=True); print(name, out.shape)

def load(e, state): e.load(open(os.path.join(ROOT, 'romdata', 'states', state + '.bin'), 'rb').read())
def ram(e): return e.ram()[0x7E0000]

def play(e, n, keys=[]):
    """n フレーム進める。会話は B で送り、自機の耐久は保つ"""
    for t in range(n): r = ram(e); W(e, 0x14D4, 256); e.step(['B'] if r[0x3CE] == 1 and t % 8 < 4 else keys)

def ship(e):
    """場面 5・6 の母艦（手前の面 BG1）と、場面 6 の地図の絵（着地した母艦）・手前の岩（奥の面 BG2 の下の帯。機体より前に見える）。
    母艦の絵の (0, 0) は、母艦の位置 $7A・$7C（面の送りは 1−$7A・−1−$7C。実）。絵は左の端 −16・上の端 −16 から 432×136。傷の無い絵（場面 5）は左の塔と下の腹を読みこまないので、その分は場面 6 の絵で足す"""
    at = lambda m: m[(np.arange(136) - 16)[:, None] % 256, (np.arange(432) - 16)[None] % 512].copy(); out = lambda n, a: Image.fromarray(a).save(os.path.join(ROOT, 'bg', n), optimize=True)
    load(e, 'st_s6_start'); play(e, 850); play(e, 150, ['LEFT']); st = e.save(); r = ram(e); hit = at(bgmap(st, 0)[0]); rock = bgmap(st, 1)[0]
    assert (S(U(r, 0x7A)), S(U(r, 0x7C)), U(r, 0x19CC)) == (14, 125, 2254)                       # 着地したあと：母艦は通しの横 2268・縦 125、カメラの左の限界
    load(e, 'st_s5_end'); e.run(5); new = at(bgmap(e.save(), 0)[0]); full = hit.copy(); full[:88, 104:] = new[:88, 104:]; out('../sprites/scene5/ship.png', full)
    M = np.zeros((480, 1024, 4), np.uint8); x, y = 2268 - 2048 - 16, 256 + 125 - 16               # 試作の地図の x ＝ 原作の通しの横 − 2048、y ＝ 画面の縦 ＋ 256
    M[y:y + 136, x:x + 432] = hit[:480 - y]
    F = np.roll(rock, -1, 0)[:224].copy(); F[:167] = 0; out('valken_far_06r.png', F)               # 手前の岩（帯 167〜。横はカメラと同じ割合＝地面）
    out('valken_s06.png', M); print('母艦', full.shape)

def screen(img, bs):
    """面の絵を、画面の 224 行にそろえる。いちばん下の行は画面に出ず（実機の画面の最後の 2 行は同じ絵。5 場面で差 0）、地図のそこはごみのことがあるので、すぐ上の行を写す"""
    pic = np.roll(img, -S(bs[0][2]) - 1, 0)[:224].copy(); pic[223] = pic[222]; return pic

def still(e):
    """面の絵が動かない場面：面の地図をそのまま使う"""
    for name, (state, n, wide, *rock) in FROM.items():
        if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
        load(e, state); play(e, n); count = {y: Counter() for y in range(8, 224)}
        for f in range(8):
            e.run(6, ['RIGHT'] if f else []); img, _, sky, s, bs = seen(e, ram(e))
            for y in count: count[y].update(map(tuple, s[y][sky[y]]))
        pic = screen(img, bs)[:, :wide]
        if rock: pic[rock[0]:] = Counter(map(tuple, pic[rock[0] - 1])).most_common(1)[0][0]   # 岩の後ろは、すぐ上の行の色（山のすその暗い緑。実機の岩の上と同じ）
        print(name, '帯', bs); save(name, pic, None if name == GLOW else sky_rows(count, 224))   # 画面の行にそろえる（場面 4 は 3 行ずれている）

GLOW = '13'
def glow(e):
    """場面 12・13 の、町の燃える空の帯 13sky（試作 526。プ＋実）：行ごとの色の表 $7E:971C（1 行 2 バイト）を、原作は 0〜31 行ずらして画面の 5 行目から当て、照り返しの高さをゆらす（$86:EBD0）。
    絵は表を縦に並べた物で、上の 5 行は表の始めの色。画面では、ゆれの高さだけ上へずらして描く。実機の画面の色と合うことを確かめてから書く"""
    load(e, FROM[GLOW][0]); play(e, FROM[GLOW][1]); r = ram(e); lv = (U(r, 0x96ED) - 0x971C) // 2; c = np.array([U(r, 0x971C + 2 * i) for i in range(224 - 5 + 31)]); t = np.stack([c & 31, c >> 5 & 31, c >> 10], 1); e.step([])
    img, _, sky, s, _ = seen(e, ram(e)); ok = np.array([(s[y][sky[y]] // 8 == t[y - 5 + lv]).all(-1).mean() for y in range(24, 224) if sky[y].sum() > 20]); print('空の点が表の色と同じ割合', '%.3f' % ok.mean(), '行', len(ok)); assert ok.mean() > 0.9
    t = np.concatenate([np.repeat(t[:1], 5, 0), t]); out = np.repeat((t * 255 // 31).astype(np.uint8)[:, None], 8, 1); Image.fromarray(out).save(os.path.join(ROOT, 'bg', 'valken_far_%ssky.png' % GLOW), optimize=True); print(out.shape)

def dusk(e):
    """場面 7 の空が昼から夕焼けに替わる途中の、奥の景色 4 枚 07d1〜07d4（検証 112.2・113.4、試作 525。プ＋実）。画面の横が 2432 に届くと（$82:B6B8）、色の組 5 と空の行ごとの色が 3 段で寄っていく：32 か 34 f おき × 13、33 f おき × 16、41 f おき × 24。
    撮る f（始まってから）は、段の終わりの 431・959 と、3 段目のまん中と終わりの 1450・1960。自機が傷を受けて画面が赤い間（$196A）は使わない。上の 24 行は、耐久と武器の表示の無い右の端だけを見る"""
    load(e, 'st_sc07_dusk'); t0 = None; at = dict(zip((431, 959, 1450, 1960), ('07d1', '07d2', '07d3', '07d4'))); t = 0
    while at:
        r = ram(e); W(e, 0x14D4, 256)
        if t0 is None and U(r, 0x19CC) >= 0x980: t0 = t
        k = min(at)
        if t0 is not None and t - t0 >= k and not U(r, 0x196A):
            img, _, sky, s, bs = seen(e, r); sky[:24, :244] = False; count = {y: Counter(map(tuple, s[y][sky[y]])) for y in range(8, 224)}; save(at.pop(k), screen(img, bs)[:, :512], sky_rows(count, 224, 8))
        e.step(['RIGHT'] if t < 40 else []); t += 1

def walk(e, runs, frames, parts, kill=None, late=0, fill=False):
    """面の絵が動く場面：動かしながら、画面に見えた所を面の座標へ貼り集める。parts：[名前, 上の端の行, 行の数（1 周り）, 幅, その絵を使う時か（主記憶 → bool）, 左の端の列]。late：始めの暗い f を飛ばす。runs：[状態ファイル, 押すキー] の一覧（順に貼り足す）。kill：この f から、硬い物の耐久力を尽きさせる（面を先へ進めるため）"""
    pics = {q[0]: [np.zeros((q[2], q[3], 4), np.uint8), {y: Counter() for y in range(q[2])}] for q in parts}; near = {q[0]: np.zeros((q[2], q[3]), bool) for q in parts}   # near：画面に見えた所
    for state, ks in runs:
        load(e, state); last = None
        for t in range(frames):
            r = ram(e); W(e, 0x14D4, 256); at = (S(U(r, 0x1C4)), S(U(r, 0x1C6)))
            if kill and t >= kill:
                for b in range(0x600, 0x1A00, 2):
                    if U(r, b + 2) in (0x8283, 0x8483) and U(r, b) >= 0x8000 and 300 < S(U(r, b + 10)) < 9000: W(e, b + 10, 0xFFFF)
            if t % 4 == 0 and t >= late and (last is None or max(abs(at[0] - last[0]), abs(at[1] - last[1])) >= 12):
                q = next((q for q in parts if q[4](r)), None)
                if q:
                    last = at; _, pic, sky, s, _ = seen(e, r); P, C = pics[q[0]]
                    for y in range(224):
                        v = (y + at[1] + 1 - q[1]) % q[2]; h = at[0] - q[5]; x0, x1 = max(0, h), min(q[3], h + 256); a = pic[y, x0 - h:x1 - h]; m = a[:, 3] > 0; P[v, x0:x1][m] = a[m]; near[q[0]][v, x0:x1] = True
                        if y > 7: C[v].update(map(tuple, s[y][sky[y]]))   # 画面の上 8 行は映らないので、色は数えない
            e.step(['B'] if r[0x3CE] == 1 and t % 8 < 4 else ks if t % 60 < 50 else [])
    if fill:   # 行かなかった所は、いちばん多い色（岩の間の暗い色）
        for n, (P, C) in pics.items(): k = P[..., 3] > 0; P[~near[n] & ~k] = Counter(map(tuple, P[k])).most_common(1)[0][0]
    for n, (P, C) in pics.items(): save(n, P, sky_rows(C, len(P)), np.array([bool(C[y]) or P[y, :, 3].any() for y in range(len(P))]))

if __name__ == '__main__':
    e = emu.Emu('v'); only = sys.argv[1:]
    if not only or 'ship' in only: ship(e)
    if not only or 'still' in only: still(e)
    if not only or 'dusk' in only: dusk(e)
    if not only or 'glow' in only: glow(e)
    if not only or '14' in only: walk(e, [('st_sc14_play', ['UP', 'B', 'RIGHT']), ('st_sc14_play', ['UP', 'B', 'LEFT'])], 1190, [['14', 0, 384, 320, lambda r: r[0x19D0] == 14, -1]], 300)   # 議事堂の広間（場面 15 も同じ絵）
    # ステージ2（小惑星と星。横 1/32・縦は止まる。進みながら面の絵を書き足す）と場面 10（洞窟の奥。横 1/16・縦 1/4。下の端まで 310 行）。検証 410 章
    if not only or '01' in only: walk(e, [(q, ['RIGHT']) for q in ('st_stage2', 'st_stage2_fly', 'st_s2_k28', 'st_s2_gate', 'st_s2_inside', 'st_s2_right_top')], 120, [['01', 0, 224, 624, lambda r: r[0x19D0] == 1, 0]])
    if not only or '10' in only: walk(e, [('st_sc10_play', ['RIGHT']), ('st_sc10_tour_end', ['LEFT']), ('st_sc10_tour_end', ['RIGHT'])], 700, [['10', 0, 320, 528, lambda r: r[0x19D0] == 10, 0]], late=60, fill=True)
    if not only or '05' in only: walk(e, [('st_s5_play', [])], 4000, [['05a', -256, 736, 256, lambda r: r[0x19D0] == 5 and U(r, 0x19C2) < 2048, -9], ['05b', 0, 352, 256, lambda r: r[0x19D0] == 5 and U(r, 0x19C2) > 2450, -9]])   # 大気圏突入：地球のふち → 山
