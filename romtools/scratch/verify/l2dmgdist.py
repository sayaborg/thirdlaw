"""レイノス2 任務 3 の原作 ROM をエミュレーターで測る。比較先は dmgdist_proto.js。
python3 romtools/scratch/verify/l2dmgdist.py 11,13,35,47 [-40,-70,-100,-130,-160] [--trace] [--compare] [--no-missiles | --sync-missiles] [--fixed] [--level] [--no-spread] [--omit=物体番号,フレーム]
--sync-missiles は保存時の誘導弾とその後に出る弾の初期条件だけを開発版に渡す。
"""
import collections
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
import leynos2_weapon_fire as W

e = W.e
# 保存状態では右に壁がある。標準は開けた左方向。位置は自機の足元を原点とする。
DISTANCES = [-40, -70, -100, -130, -160]
AIM = 40
FIRE = 50


def read32(a):
    return e.peek16(a) << 16 | e.peek16(a + 2)


def write16(a, v):
    e.poke8(a, v >> 8 & 255)
    e.poke8(a + 1, v & 255)


def trace(f, target, loss):
    box = read32(target + 76)
    rect = [W.s16(e.peek16(box + 2 * i)) / 16 for i in range(4)] if box else []
    objects = W.objs()
    missiles = [(n, x - 1024, y - 1024) for n, (proc, _, x, y) in objects.items()
                if proc in (0x06036454, 0x06036528)]
    shots = []
    for n, (proc, life, x, y) in objects.items():
        if proc == 0x06021AF0:
            b = W.OT + 120 * n
            shots.append((n, life, x - 1024, y - 1024, W.s16(e.peek16(b + 16)) / 16,
                          W.s16(e.peek16(b + 18)) / 16))
    print('発射入力から', f, '敵の箱（中心・半幅の順で横、縦）', rect,
          '損傷', loss, '弾（番号・残り・横・下・横速度・下速度）', shots, '誘導弾（番号・横・下）', missiles)


def missile_starts(frame, previous, launches):
    """$06036454 は初期化中。発射口にはすでに弾がある。$06036528 で初速が確定する。"""
    current = {}
    for n in range(113, 128):
        b = W.OT + n * 120
        proc = read32(b + 4)
        if proc == 0x06036454:
            start = previous.get(n)
            current[n] = frame if start is None else start
            continue
        if proc != 0x06036528:
            continue
        current[n] = None
        start = previous.get(n, frame)
        if start is None:
            continue
        # r10 = b - 36。誘導の間隔・次の補正までの残り・燃焼時間は +18/+20/+24。
        def word(offset):
            return W.s16(e.peek16(b + offset))

        phase = {0x06036620: 'push', 0x06036660: 'home'}[read32(b)]
        if phase == 'home' and word(-12) < 0:
            phase = 'free'
        launches.append(dict(frame=start, ready=frame, slot=n, ph=phase,
                             x=word(32) / 16 - 1024, y=word(34) / 16 - 1024,
                             vx=word(16) / 16, vy=word(18) / 16,
                             turn=word(-18), k=word(-16), fuel=word(-12)))
    return current


def measure(gun, distance, verbose, no_missiles, omit, fixed, level, launches=None, no_spread=False, before_step=None):
    W.load('l2_duel_m3_r1.st')
    e.run(2)
    W.setslot(2, gun)
    if fixed:
        W.fix_launch_offset()
    if no_spread:
        W.fix_launch_spread()
    e.run(4)
    enemies = [W.OT + 120 * n for n in range(81, 113)]
    target = max((a for a in enemies if 0x060A0000 <= read32(a + 4) < 0x060C0000
                  and 0 < e.peek16(a + 28) < 0x7000), key=lambda a: e.peek16(a + 28))
    counts = collections.Counter()
    hits = []
    f = 0
    if launches is not None:
        previous = missile_starts(0, {}, launches)
    for tick in range(1, 501):
        talk = e.peek16(0x06018A58)
        write16(0x060189A8, 700)
        if talk & 1 and talk >> 8:
            e.step(['A'] if tick % 16 < 4 else [])
            continue
        write16(target + 32, (1024 + distance) * 16)
        write16(target + 34, 1024 * 16)
        write16(target + 28, 5601)
        # 水平比較のときだけ、自動照準の印を落として銃の角度を 0 にする。
        if level and f >= 3:
            e.poke8(0x06018994, e.peek8(0x06018994) & ~4)
            write16(0x060189A0, 0)
        keys = ['RIGHT' if distance > 0 else 'LEFT'] if f < 3 else []
        # 比較実験でだけ、射線に入る敵の誘導弾を退避。元の保存状態は変えない。
        if no_missiles or (omit and f + 1 - AIM == omit[1]):
            for slot in range(113, 128) if no_missiles else [omit[0]]:
                a = W.OT + 120 * slot
                if read32(a + 4) in (0x06036454, 0x06036528):
                    write16(a + 32, (1024 + 420) * 16)
                    write16(a + 34, (1024 - 200) * 16)
        if before_step and f >= AIM:
            before_step(f + 1 - AIM, target)
        e.step(keys + (['B'] if f >= AIM else []))
        f += 1
        if launches is not None:
            previous = missile_starts(f, previous, launches)
        if f <= AIM:
            continue
        loss = 5601 - e.peek16(target + 28)
        if verbose:
            trace(f - AIM, target, loss)
        if 0 < loss < 5601:
            counts[loss] += 1
            hits.append(f - AIM)
        if f == AIM + FIRE:
            break
    else:
        raise RuntimeError('任務 3 の射撃が完了しない')
    return dict(counts), hits


def prototype(guns, distances, launches=None):
    """同条件を開発版で実行し、各距離での損傷ごとの回数と命中時刻を読む。"""
    args = ['node', str(Path(__file__).with_name('dmgdist_proto.js')),
            ','.join(W.N[str(g)] for g in guns), ','.join(map(str, distances)), '--json']
    args.extend(k for k in ('--no-missiles', '--fixed', '--level', '--no-spread') if k in sys.argv)
    if launches is not None:
        args.append('--sync-missiles')
    if '--trace' in sys.argv:
        args.append('--trace')
    out = {}
    data_in = json.dumps(launches) if launches is not None else None
    for row in subprocess.check_output(args, input=data_in, text=True).splitlines():
        data = json.loads(row)
        out[data['gun'], data['distance']] = ({int(k): v for k, v in data['counts'].items()}, data['hits'])
    return out


def total(counts):
    return sum(damage * n for damage, n in counts.items())



if __name__ == '__main__':
    args = [v for v in sys.argv[1:] if not v.startswith('--')]
    omit = next((tuple(map(int, v[7:].split(','))) for v in sys.argv if v.startswith('--omit=')), None)
    if omit and (len(omit) != 2 or not 113 <= omit[0] <= 127 or not 1 <= omit[1] <= FIRE):
        raise SystemExit('--omit=物体番号,フレーム（物体 113〜127、発射入力から 1〜50）')
    distances = list(map(int, args[1].split(','))) if len(args) > 1 else DISTANCES
    guns = list(map(int, args[0].split(',')))
    if omit and '--compare' in sys.argv:
        raise SystemExit('--omit は原作の物体番号を使うため、開発版との同時比較には使えません')
    sync = '--sync-missiles' in sys.argv
    if sync and ('--compare' not in sys.argv or '--no-missiles' in sys.argv):
        raise SystemExit('--sync-missiles は --compare と一緒に使い、--no-missiles は外してください')
    dev = prototype(guns, distances) if '--compare' in sys.argv and not sync else None
    same_damage = same_time = same_first = same_total = 0
    for gun in guns:
        for distance in distances:
            launches = [] if sync else None
            counts, hits = measure(gun, distance, '--trace' in sys.argv, '--no-missiles' in sys.argv,
                                   omit, '--fixed' in sys.argv, '--level' in sys.argv, launches,
                                   '--no-spread' in sys.argv)
            if sync:
                dev = prototype([gun], [distance], launches)
            name = W.N[str(gun)]
            print(gun, name, '距離', distance, '傷', counts,
                  '合計', total(counts), '当たった f', *hits, flush=True)
            if dev is not None:
                other, times = dev[name, distance]
                same_total += total(counts) == total(other)
                same_damage += counts == other
                same_time += hits == times
                same_first += hits[:1] == times[:1]
                if counts != other or hits != times:
                    print('  開発版の傷', other, '合計', total(other), '当たった f', *times)
    if dev is not None:
        print(len(guns) * len(distances), '条件での一致数　初弾', same_first, '全命中時刻', same_time,
              '損傷別の回数', same_damage, '合計損傷', same_total)
