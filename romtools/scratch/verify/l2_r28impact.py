"""任務 1 の R28 の上昇中・降下中に同じ敵弾を当てて、損傷と軌道を対照と比べる。"""
import json

from l2_r28jump import address, e, load, location, ptr, signed, write16, write32


def impacts():
    # l2hitgap.py と同じ任務 1 の通常弾。物 16 を自機右上の空中に置き、威力と弾速を変えずに当てる。
    load('l2_run_m1_12000')
    e.run(1)
    for _ in range(19):
        write16(address(3) + 28, 700)
        e.step([])
    t = address(16)
    shots = [address(n) for n in range(128, 142)
             if ptr(address(n)) == 0x06039114 and ptr(address(n) + 4) == 0x06035380]
    assert ptr(t + 4) == 0x060AA8F8 and len(shots) == 6
    write16(t + 28, 30000)
    write16(t + 32, signed(address(3) + 32) + 70 * 16)
    write16(t + 34, signed(address(3) + 34) - 35 * 16)
    write32(t, 0x060AABC4)
    state = e.save()
    rounds = [[signed(b+16), signed(b+18), signed(b-22)] for b in shots]
    cases = []
    for vy in (-28, 28):
        for n in (0, 1, 2, 4, 6):
            e.load(state)
            write16(t + 16, 8)
            write16(t + 18, vy)
            for b in shots[:n]:
                write16(b + 32, signed(t + 32) - signed(b + 16))
                write16(b + 34, signed(t + 34) - 20 * 16 - signed(b + 18))
            trajectory = []
            x0, y0 = location(16)
            for f in range(6):
                e.step([])
                if f == 0:
                    assert all(not ptr(b + 4) for b in shots[:n])
                x, y = location(16)
                trajectory.append([x-x0, y-y0, signed(t + 16)/16, signed(t + 18)/16])
            cases.append(dict(vy=vy/16, count=n, loss=30000-signed(t + 28), path=trajectory))
    return dict(rounds=rounds, cases=cases)


if __name__ == '__main__':
    print(json.dumps(impacts()))
