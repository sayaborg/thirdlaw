"""ガンハザードを原作エミュレーターで測る。

python3 romtools/gunhazard.py moves    5 機の歩き・跳躍・落下・ダッシュ（px・フレーム）
python3 romtools/gunhazard.py heights  5 機の立った絵の高さ（px）
python3 romtools/gunhazard.py stages   デバッグ画面にある面の一覧
python3 romtools/gunhazard.py weapons  主武器の記録（ROM の表）
python3 romtools/gunhazard.py special  特殊武器の記録（ROM の表）
python3 romtools/gunhazard.py shots    主武器の弾の向き・速さと、撃つ間（段 1〜5。レーザーは弾が無い）
python3 romtools/gunhazard.py fuel     5 機の噴射が続く長さと、着地のあとの戻り

原作に残るデバッグ画面（ROM の $C0:02ED を $F1 にすると出る。TCRF）から機体と面を選ぶ。書きかえた ROM は一時ファイルに置く。
自機の記録は主記憶 $7E:0E00 から：＋0C 横の速さ、＋10 縦の速さ、＋14 画面上の横、＋18 縦（どれも 16.16、縦は下が正）。
自機の弾の枠は $08C0 から 0x40 おき：＋0C 横の速さ、＋10 縦の速さ、＋1C 年齢、＋24 威力。デバッグ画面の状態では、間・威力・弾倉に熟練度の倍が掛かっている。
"""
import re
import sys
import tempfile

import numpy as np

import rom_paths

BODIES = {'ハービーG': 5, 'スティンガー': 0, 'シルヴァファング': 1, 'ナイトマスター': 2, 'ドラグーン': 3}   # 画面の並び順での番号
HUMAN, WRAM = 4, 0x7E0000
data = bytearray(open(rom_paths.ROM['g'], 'rb').read())
STAGES = [bytes(data[i:i + 9]).decode().split()[0] for i in range(0x780E9, 0x7879D, 13)]   # 作り手の試験用 3 つ、1-1〜11-4D


class Game:
    def __init__(s):
        from emu import Emu
        rom = bytearray(data)
        rom[0x2ED] = 0xF1
        s.file = tempfile.NamedTemporaryFile(suffix='.sfc')
        s.file.write(rom)
        s.file.flush()
        rom_paths.ROM['g'] = s.file.name
        s.e = Emu('g')
        s.e.run(300)
        s.menu = s.e.save()

    def start(s, body, stage, wait=420, arm=(0, 0), shield=0, marks=0, came=0):
        """arm：主武器の [種類 0 バルカン・1 ショットガン・2 レーザー・3 ナパーム, 段 0〜4]、shield：盾の番号 1〜4（面を読みこむ間に主記憶へ書く）、marks：立てておく出来事の印（$7E7614 の 1 バイト目）、came：どこから来たか（$1CDE）。同じ面の何度目の訪問かは、この 2 つから $C4:5663 が決めて $1CDA に入れる"""
        s.e.load(s.menu)
        for key, n in (('RIGHT', body), ('DOWN', 2), ('RIGHT', arm[0]), ('DOWN', 1), ('RIGHT', arm[1]), ('DOWN', 2), ('RIGHT', STAGES.index(stage))):
            for _ in range(n):
                s.e.tap(key, 4, 6)
        s.e.tap('START', 6, 0)
        for _ in range(wait):
            if shield: s.e.data.memory.assign(0x7E7547, '|u1', shield)
            if marks: s.e.data.memory.assign(0x7E7614, '|u1', marks); s.e.data.memory.assign(0x7E1CDE, '<u2', came)
            s.e.step([])
        s.at = s.e.save()

    def special(s, grp, stage='5-1', body=3, only=None, lv=0):
        """特殊武器を 4 種類ずつ（grp 0〜3。表 SPECIAL の順）持たせて面に入る。機体は枠が 4 つのナイトマスター。戻り値の関数に 0〜3 を渡すと、その枠に持ち替えた所から始まる。
        持ち物は主記憶 $7E754F から（表の番号＋1）、残弾は $7E7555 から。デバッグ画面が面を読みこむ間に書くと、原作の用意の係（$C4:281A）がそのまま使う。X で持ち替え、A で撃つ。body：デバッグ画面の機体の番号、only：表 SPECIAL の番号。渡すと、どの枠もその 1 種類にする"""
        e = s.e; e.load(s.menu)
        for key, n in (('RIGHT', body), ('DOWN', 5), ('RIGHT', STAGES.index(stage))):
            for _ in range(n): e.tap(key, 4, 6)
        for f in range(430):
            e.step(['START'] if f < 6 else [])
            if 8 < f < 300:
                for i in range(4): e.data.memory.assign(0x7E0000 + 0x754F + i, '|u1', 1 + lv + 5 * (4 * grp + i if only is None else only)); e.data.memory.assign(0x7E0000 + 0x7555 + 2 * i, '<u2', 40)
        s.at = e.save()

        def hold(i):
            e.load(s.at)
            for f in range(12 * i + 20): e.step(['X'] if f < 12 * i and f % 12 < 4 else [])
        return hold

    def play(s, keys):
        """始めの状態から入力を並べて、1 フレームごとの（横の速さ, 縦の速さ, 縦の位置）"""
        s.e.load(s.at)
        rows = []
        for k in keys:
            s.e.step(k)
            w = s.e.ram()[WRAM]
            rows.append([int(np.frombuffer(w[a:a + 4], '<i4')[0]) / 65536 for a in (0xE0C, 0xE10, 0xE18)])
        return np.array(rows)


def moves():
    g = Game()
    R, B, N = ['RIGHT'], ['B'], []
    for name, body in BODIES.items():
        g.start(body, '5-1')
        walk = g.play([R] * 60 + [N] * 30)
        dash = g.play([R] * 3 + [N] * 3 + [R] * 60)
        hop = g.play([B] * 4 + [N] * 70)
        hold = g.play([B] * 300)
        dv = lambda a: float(np.median(np.diff(a)))
        print(f'{name}：歩き {walk[:, 0].max():.4f} 加速 {dv(walk[2:18, 0]):.4f}／ダッシュ {dash[:, 0].max():.4f}'
              f'／跳ぶ {hop[:, 1].min() - dv(hold[2:20, 1]):.4f} 高さ {hop[0, 2] - hop[:, 2].min():.0f} px'
              f'／落下 {dv(hop[8:40, 1]):.4f}、押す間 {dv(hold[2:20, 1]):.4f}、噴射で上昇 {-dv(hold[80:110, 1]):.4f} 上限 {-hold[60:, 1].min():.2f}')


def air():
    """宙の横の動き：跳んだ後に、離す・逆を押す・押し続ける時の横の速さ（4 f おき）"""
    g = Game(); g.start(0, '5-1'); R, L, N, B = ['RIGHT'], ['LEFT'], [], ['B']
    for name, pre in (('歩き', [R] * 40), ('ダッシュ', [R] * 3 + [N] * 3 + [R] * 12), ('立ち', [N] * 20)):
        for how, k in (('離す', N), ('逆', L), ('押す', R)):
            v = g.play(pre + [pre[-1] + B] * 8 + [k + B] * 8 + [k] * 44)[:, 0]
            print(f'{name}から跳んで{how}：', ' '.join(f'{a:.2f}' for a in v[len(pre) - 1::4]))


def heights():
    g = Game()
    shot = lambda body: (g.start(body, '5-2'), np.array(g.e.img()).astype(int))[1]
    human = shot(HUMAN)
    for name, body in BODIES.items():
        d = np.abs(shot(body) - human).sum(2)[22:, 35:130] > 0
        rows = np.where(d.any(1))[0]
        print(f'{name}：{rows.max() - rows.min() + 1} px')


def stages():
    names = [s for s in STAGES if s[0].isdigit()]
    areas = {}
    for s in names:
        a, b = re.match(r'(\d+)-(\d+)', s).groups()
        areas.setdefault(int(a), {}).setdefault(int(b), []).append(s)
    for a, rows in areas.items():
        print(f'{a}：{len(rows)} 面', ' '.join('/'.join(v) for v in rows.values()))
    print('合計', sum(map(len, areas.values())), '面、場面', len(names))


def weapons():
    # 記録は機関砲と散弾銃が 23 バイト、レーザーが 26、ナパームが 20 バイトずつ。画面に出る攻撃力は威力の半分
    for name, at, size in (('25mm バルカン', 0x2EE91, 23), ('35mm ショットガン', 0x2EF04, 23), ('レーザーガン', 0x2EF77, 26), ('ナパームガン', 0x2F053, 20)):
        for lv in range(5):
            r = data[at + size * lv:][:6]
            print(f'{name} {lv + 1}：弾倉 {r[0]} 威力 {r[2] + 256 * r[3]} 間 {r[4]}')


# 特殊武器の並び（画面の略号の順。$C2:EDA3 の表の 30 番から 5 段ずつ）
SPECIAL = ['ホーミングミサイル', 'ミサイルポッド', 'バズーカ', 'デコイ', 'ワイアレスガンポッド', 'グレネードランチャー', 'バウンスショット', 'アッパーバルカン',
           'リペアフィールド', 'スパークショット', 'マインスプリンクラー', 'ファイアーバーナーガン', 'グラウンドシーカー', 'パラライザー', 'ハードナックル', 'アーマープレート']


def special():
    word = lambda a: data[a] | data[a + 1] << 8
    for k, name in enumerate(SPECIAL):
        for lv in range(5):
            r = 0x20000 + word(0x2EDA3 + 2 * (30 + 5 * k + lv))
            ammo, power, wait = word(r + 8), word(r + 10), word(r + 12)
            if name == 'アーマープレート':
                print(f'{name} {lv + 1}：耐久 {ammo}')
            elif name == 'ハードナックル':   # 弾数なし。後ろの 2 バイトは別の表の番地
                print(f'{name} {lv + 1}：威力 {power}')
            else:   # 撃ち続ける 2 種類は、間の上のバイトに別の値が入る。パラライザーは威力の上のバイトも別の値
                print(f'{name} {lv + 1}：弾数 {ammo} 威力 {power & 255 if name == "パラライザー" else power} 間か続く長さ {wait & 255 if name in ("スパークショット", "ファイアーバーナーガン") else wait}')


def shots():
    g = Game()
    fix = lambda q, a: int.from_bytes(q[a:a + 4], 'little', signed=True) / 65536
    for kind, name in ((0, '25mm バルカン'), (1, '35mm ショットガン'), (3, 'ナパームガン')):
        for lv in range(5):
            g.start(BODIES['スティンガー'], '5-1', arm=(kind, lv))
            old, new, born, head = set(), [], [], None
            for f in range(130):
                g.e.step(['Y'])
                w = bytes(g.e.ram()[WRAM][0x8C0:0xCC0])
                on = {i for i in range(16) if w[64 * i:64 * i + 4] != bytes(4) and w[64 * i + 0x1C] < 3 and (fix(w, 64 * i + 12) or fix(w, 64 * i + 16))}
                fresh = {w[64 * i:64 * i + 2] for i in on - old}   # 枠の頭の 2 バイトは物の種類。ナパームの残す炎を数えない
                head = head or fresh
                if fresh & head:
                    born.append(f)
                    new = new or [(fix(w, 64 * i + 12), -fix(w, 64 * i + 16)) for i in sorted(on)]
                old = on
            print(f'{name} {lv + 1}：間 {int(np.median(np.diff(born)))} f、弾 {len(new)} 個', ' '.join(f'{np.hypot(*v):.2f} px/f {np.degrees(np.arctan2(v[1], v[0])):+.1f}°' for v in new))


def fuel():
    g = Game()
    for name, body in BODIES.items():
        g.start(body, STAGES[0])
        out = []
        for _ in range(2):
            up = g.play([['B']] * 420)[:, 1]
            g.at = g.e.save()
            on = next(f for f in range(6, 420) if up[f] < 0 and up[f - 1] - up[f] > 0.03)   # 上りの減速が終わり、噴射で速くなり始めた所
            out.append(next(f for f in range(on + 100, 420) if up[f] - up[f - 1] > 0.1) - on)
            g.play([[]] * 170)
            g.at = g.e.save()
        print(f'{name}：噴射 {out[0]} f、着地してもう一度 {out[1]} f')


if __name__ == '__main__':
    {'moves': moves, 'heights': heights, 'stages': stages, 'weapons': weapons, 'special': special, 'shots': shots, 'fuel': fuel, 'air': air}[sys.argv[1]]()
