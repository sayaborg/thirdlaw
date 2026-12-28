#!/usr/bin/env python3
"""設定書 docs/WORLD.md の数値を計算し直す。使い方：python3 tools/world_numbers.py"""
from math import exp, log, pi, sqrt

G = 9.80665
YEAR, AU = 3.15576e7, 1.495979e11
MU_E, R_E, OMEGA = 3.986004e14, 6.378137e6, 7.292115e-5      # 地球の重力定数・赤道半径・自転
MU_S, MU_M, R_M = 1.327124e20, 4.9028e12, 1.7374e6           # 太陽・月
EV, U, TNT = 1.602177e-19, 1.660539e-27, 4.184e15            # J、kg、メガトン
R_GEO = (MU_E / OMEGA**2) ** (1 / 3)


def show(title, *rows):
    print('\n## ' + title)
    for name, value, unit in rows:
        print(f'{name}：{value:,.0f} {unit}' if isinstance(value, float) and 1000 <= value < 1e9 else f'{name}：{value:.3g} {unit}' if isinstance(value, float) else f'{name}：{value} {unit}')


def release_altitude(v_inf):
    """軌道エレベーターで、放すだけで無限遠の速さ v_inf [m/s] になる高度 [km]"""
    lo, hi = R_GEO, 1e9
    for _ in range(80):
        r = (lo + hi) / 2
        lo, hi = (r, hi) if (OMEGA * r)**2 - 2 * MU_E / r < v_inf**2 else (lo, r)
    return (lo - R_E) / 1e3


def hohmann(au):
    """地球から au [天文単位] へ最小の燃料で行く時：[片道の年数, 地球を離れる速さ m/s]"""
    a = (1 + au) / 2
    return a**1.5 / 2, sqrt(MU_S * (2 / AU - 1 / (a * AU))) - sqrt(MU_S / AU)


def cut_at_root(spec, z):
    """軌道エレベーターの根元を切り離した後、高さ z [m] の綱にかかる力 [切る前に対する %]。
    綱はどこも同じ応力（比強度 spec [m²/s²] の半分）で張る先細りで、高さ 10 万 km の先におもりが付く。切り離すと、全体が上へ速まる"""
    c, end, n = spec / 2, R_E + 1e8, 20000
    area = lambda r: exp((MU_E * (1 / R_E - 1 / r) - OMEGA**2 * (r * r - R_E**2) / 2) / c)      # 根元を 1 とした太さ
    mass = lambda a, b: sum(area(a + (i + 0.5) * (b - a) / n) for i in range(n)) * (b - a) / n
    pull = OMEGA**2 * end - MU_E / end**2                                                      # 先のおもりが 1 kg あたり引く力
    a = c / (mass(R_E, end) + c * area(end) / pull)
    t = area(R_E + z)                                                                          # 切る前の力（根元の力が 1）
    return 100 * (t - 1 + mass(R_E, R_E + z) * a / c) / t


def elevator():
    phi = MU_E / R_E - MU_E / R_GEO - OMEGA**2 / 2 * (R_GEO**2 - R_E**2)
    rows = [('静止軌道の高度', (R_GEO - R_E) / 1e3, 'km'), ('1 kg を上げる仕事', phi / 1e6, 'MJ'), ('同', phi / 3.6e6, 'kWh')]
    rows += [(f'比強度 {s} GPa/(g/cm³) の時の太さの比', exp(phi / (s * 1e6)), '倍') for s in (30, 48, 77)]
    rows += [('放すだけで地球を離れる高度', release_altitude(0), 'km'), ('木星へ届く高度', release_altitude(hohmann(5.203)[1]), 'km')]
    rows += [('ロケットの、軌道に着く時の残りの重さ（Δv 9.4・噴射 3.4 km/s）', 100 * exp(-9.4 / 3.4), '%')]
    rows += [(f'根元を切り離した後、高さ 300 km の綱にかかる力（比強度 {s}）', cut_at_root(s * 1e6, 3e5), '% （切る前を 100）') for s in (30, 50, 80)]
    show('軌道エレベーター', *rows)


def muon():
    fusions, cost, eta = 150, 6.0, 0.4      # ミューオン 1 個あたりの核融合の回数、作るのに要る電力 GeV、発電の効率
    out = lambda m: fusions * (3.5 + 14.1 * m) / 1e3 * eta
    show('ミューオン触媒核融合（ミューオン 1 個あたり）', ('作るのに要る電力', cost, 'GeV'), ('核融合だけで得る電力', out(1), 'GeV'),
         ('核分裂のブランケットで 7 倍にした電力', out(7), 'GeV'), ('同 10 倍', out(10), 'GeV'))


HE3 = 18.35e6 * EV / (3.016 * U)      # D-³He 核融合で、ヘリウム3 1 kg あたりに出る熱 [J]


def helium3():
    rows = [('ヘリウム3 1 kg の熱', HE3, 'J')]
    rows += [(f'濃さ {p} ppb の砂 1 t から', HE3 * p * 1e-6 / 1e9, 'GJ') for p in (4.2, 10.0, 20.0)]
    need = 592e18 / HE3 / 0.5
    rows += [('2024 年の世界のエネルギー 592 EJ を全部まかなうヘリウム3（効率 50%）', need / 1e3, 't/年'), ('その分の砂（10 ppb）', need / 1e-8 / 1e11, '億 t/年')]
    rows += [('KREEP の土 1 t のトリウム 18 ppm・ウラン 5 ppm を核分裂させた熱', 200e6 * EV / (235 * U) * 23e-3 / 1e9, 'GJ')]
    show('ヘリウム3', *rows)


def trip(au, alpha, engine, ratio, ve=1e5):
    """静止から au だけ進んで止まる片道の年数。alpha：エンジン 1 kg あたりの出力 W、engine：空の船に占めるエンジンの重さ、ratio：出発時 ÷ 空の重さ"""
    flow = 2 * alpha * engine / ratio / ve**2               # 出発時の重さを 1 とした、毎秒の推進剤
    def burn(m0, m1):                                       # 静止から速める時の時間と距離
        t = (m0 - m1) / flow
        return t, ve * (t - m1 / flow * log(m0 / m1))
    mid = ratio**-0.5                                       # 速める分と止まる分の Δv を等しくする
    (t1, x1), v = burn(1, mid), ve * log(ratio) / 2
    t2 = (mid - 1 / ratio) / flow
    x2 = v * t2 - burn(mid, 1 / ratio)[1]
    coast = au * AU - x1 - x2
    return (t1 + t2 + coast / v) / YEAR if coast >= 0 else float('inf')


def ship():
    m0, ve = 1e7, 1e5                     # 出発時 1 万 t、噴射の速さ 100 km/s
    rows = [('海王星まで 5 年の平均の速さ', 29.07 * AU / (5 * YEAR) / 1e3, 'km/s'), ('天王星まで 5 年', 18.2 * AU / (5 * YEAR) / 1e3, 'km/s'), *((f'ガニメデから地球（{d} 天文単位・{a} W/kg・空の船の半分がエンジン）', 12 * min(trip(d, a, 0.5, n / 100) for n in range(110, 1000)), 'か月') for a, d in ((1000, 4.2), (700, 5.2)))]
    for dv in (6.5e4, 1e5):
        mp = m0 * (1 - exp(-dv / ve)); e = mp * ve**2 / 2
        rows += [(f'Δv {dv/1e3:.0f} km/s の推進剤', mp / 1e3, 't'), ('　水素を作る氷', mp * 9 / 1e3, 't'), ('　ヘリウム3（効率 50%）', e / HE3 / 0.5, 'kg'), ('　その分の月の砂（10 ppb）', e / HE3 / 0.5 / 1e-8 / 1e9, '百万 t'), ('　半年で使い切る出力', e / (YEAR / 2) / 1e9, 'GW')]
    rows += [(f'{n}まで最小の燃料で（片道）', hohmann(a)[0], '年') for n, a in (('木星', 5.203), ('土星', 9.58), ('天王星', 19.2), ('海王星', 30.07))]
    rows += [('4.2 光年を 7.5 年で行く速さ', 4.24 / 7.5, '倍（光速の）'), ('海王星の電波の遅れ', 30.07 * AU / 2.998e8 / 3600, '時間'), ('15 年の宇宙線（探査機の中の値、1.8 mSv/日）', 1.8e-3 * 365.25 * 15, 'Sv')]
    rows += [(f'{n}の雲の上を回る速さ', sqrt(mu / r) / 1e3, 'km/s') for n, mu, r in (('木星', 1.26687e17, 7.1492e7), ('天王星', 5.794e15, 2.5559e7), ('海王星', 6.8365e15, 2.4764e7))]
    show('外惑星への航行', *rows)


def suit():
    m, thrust, burst = 5240, 5240 * 9.8 * 1.5, 101 / 60      # src/sim.js の M・thrust・fuelT
    isp, f404 = 320, 1.74 * 0.45359 / 4.44822 / 3600        # 液体ロケットの比推力 s、アフターバーナーの燃料 kg/(N·s)
    dv = 2 * 8 * 0.16 * 60                                   # レイノス2 の 8 px/f まで速めて止まる
    show('機体（5.24 t・主噴射 77 kN）', ('ロケットの燃料', thrust / (isp * G), 'kg/s'), ('　1 回の噴射（101 フレーム）', burst * thrust / (isp * G), 'kg'),
         ('アフターバーナーの燃料', thrust * f404, 'kg/s'), ('　1 回の噴射', burst * thrust * f404, 'kg'), ('面積 1 m² で空気を押して浮く動力', (m * G)**1.5 / sqrt(2 * 1.225) / 1e6, 'MW'),
         ('同 77 kN の動力', thrust**1.5 / sqrt(2 * 1.225) / 1e6, 'MW'), ('無重力で 77 m/s に速めて止まる推進剤', m * (1 - exp(-dv / (isp * G))), 'kg'),
         ('大気圏突入の運動エネルギー（7.8 km/s）', m * 7800**2 / 2 / 1e9, 'GJ'), ('1 テスラの磁石が 51 kN で吸い付く面積', 51e3 / (1 / (2 * 4e-7 * pi)), 'm²'))


def laser():
    power, spot, absorb = 3e5, pi * 0.1**2 / 4, 0.5            # 300 kW、直径 10 cm、吸われる割合
    metal = {'アルミ': (2700, 900, 640, 3.97e5), '鋼': (7850, 600, 1500, 2.7e5)}      # 密度・比熱・溶けるまでの温度差・溶かす熱
    melt = lambda name, thick: (lambda d, c, t, h: d * (c * t + h) * spot * thick / (power * absorb))(*metal[name])
    see = lambda a, b: (sqrt(2 * 6.371e6 * a) + sqrt(2 * 6.371e6 * b)) / 1e3
    burn, up = 101 / 60, 0.5 * 9.8                             # 噴射の時間、推力 1.5 倍の時の上向きの加速
    v = up * burn
    height = up * burn**2 / 2 + v**2 / 2 / 9.8
    show('対空レーザーと跳躍', ('厚さ 1 mm のアルミを溶かす時間', melt('アルミ', 1e-3), '秒'), ('厚さ 1 cm の鋼', melt('鋼', 1e-2), '秒'),
         ('噴射 1 回の跳躍の高さ', height, 'm'), ('　上がって下りるまで', burn + v / 9.8 + sqrt(2 * height / 9.8), '秒'),
         ('高さ 5 m から見える距離（6 m の機体）', see(5, 6), 'km'), ('　1 m の物', see(5, 1), 'km'), ('燃料 500 kg で噴ける時間', 500 / (5240 * 9.8 * 1.5 * 1.74 * 0.45359 / 4.44822 / 3600) / 60, '分'))


def places():
    spin = lambda r: sqrt(G / r)
    m = 4 / 3 * pi * 75**3 * 2500
    spot = lambda d, r: 1.22 * 1e-6 * r / d
    apo = lambda rp, ra: sqrt(2 * MU_E * rp / (ra * (ra + rp)))   # 近い所 rp・遠い所 ra の軌道の、遠い所での速さ
    drop, graze = sqrt(MU_E / 3.844e8) - apo(R_E, 3.844e8), apo(R_E + 1e6, 3.844e8) - apo(R_E, 3.844e8)
    push = lambda dv: m * (1 - exp(-dv / 1e4)) / 1e3              # 噴射 10 km/s の推進剤 t
    gyro = sqrt((1 + 0.938272)**2 - 0.938272**2) * 1e9 / 2.998e8 / 3e-5
    show('場所と兵器', ('ガニメデの重力（地球の）', 1.428 / G, '倍'), ('　同じ高さへ跳ぶ滞空の時間', sqrt(G / 1.428), '倍'), ('　摩擦 0.6 の床で出せる加速', 0.6 * 1.428, 'm/s²'),
         ('半径 75 m で 1 G にする回転', spin(75) * 30 / pi, '回/分'), ('　10 m/s で走る時の横向きの力', 20 * spin(75) / G, 'G'), ('半径 900 m で 1 G にする回転', spin(900) * 30 / pi, '回/分'), ('　10 m/s で走る時の横向きの力', 20 * spin(900) / G, 'G'),
         ('直径 150 m の小惑星（2.5 g/cm³）', m / 1e9, '百万 t'), ('　11.2 km/s で落ちた時', m * 11200**2 / 2 / TNT, 'メガトン'), ('　月の距離の丸い軌道から落とす Δv', drop, 'm/s'), ('　　推進剤（噴射 10 km/s）', push(drop), 't'), ('　高度 1000 km をかすめる軌道から落とす Δv', graze, 'm/s'), ('　　推進剤', push(graze), 't'),
         ('1 GeV の陽子が地球の磁場（3e-5 T）で曲がる半径', gyro / 1e3, 'km'),
         ('月から地球へ、直径 10 m の鏡（波長 1 μm）の光の半径', spot(10, 3.844e8), 'm'), ('　1 GW の時の強さ', 1e9 / (pi * spot(10, 3.844e8)**2) / 1e3, 'kW/m²'), ('　静止軌道から地上', spot(10, 3.5786e7), 'm'), ('　1000 km 先', spot(10, 1e6), 'm'),
         ('地球をばらばらにするエネルギー', 0.6 * MU_E**2 / 6.674e-11 / 6.371e6, 'J'), ('　TNT', 0.6 * MU_E**2 / 6.674e-11 / 6.371e6 / TNT, 'メガトン'),
         ('E-AS の光の速さ（6 px/f・19 cm）', 6 * 0.19 * 60, 'm/s'), ('任務 7 の引く加速（段 16 まで）', 16 / 4 * 0.16 * 60 / (9000 / 60), 'm/s²'))


if __name__ == '__main__':
    for part in (elevator, muon, helium3, ship, suit, laser, places):
        part()
