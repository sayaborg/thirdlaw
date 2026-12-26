"""任務3。MG の初弾が左へ 16 px 進む更新で、誘導弾の位置だけを変える。
照準・発射位置・散布を固定し、他の誘導弾は射線から外す。保存状態と ROM は変更しない。
"""
from collections import Counter

from l2dmgdist import W, e, measure, read32, write16

OFF = 1024 * 16
# 発射側からの距離。境界では 1/16 px ずつ前後も測る。
DIST = sorted({i * 16 for i in range(32, 85)} |
              {i * 16 + step for i in (35, 51, 66, 67) for step in (-1, 1)})


def scan(gun, body, step):
    offset = (step - 3) * 16
    hits = {}

    def probe(frame, target):
        if frame != step:
            return
        slots = [W.OT + 120 * i for i in range(33, 128)]
        shot = next(a for a in slots if read32(a + 4) == 0x06021AF0)
        missile = next(a for a in slots if read32(a + 4) == 0x06036528)
        assert e.peek16(shot + 32) == OFF - (43 + offset) * 16
        assert W.s16(e.peek16(shot + 16)) == -16 * 16
        saved = e.save()
        for x in DIST:
            e.load(saved)
            write16(missile + 32, OFF - x - offset * 16)
            write16(missile + 34, e.peek16(shot + 34))
            write16(missile + 16, 0)
            write16(missile + 18, 0)
            e.step(['B'])
            armor = e.peek16(target + 28) < 5601
            intercepted = e.peek16(missile + 28) == 0
            assert not (armor and intercepted)
            hits[x] = '胴' if armor else '誘導弾' if intercepted else '通過'
        e.load(saved)

    measure(gun, -body, False, True, None, True, True, no_spread=True, before_step=probe)
    assert len(hits) == len(DIST)
    print(W.N[str(gun)], '胴', body, 'px', dict(Counter(hits.values())))
    for edge in (35, 51, 66, 67):
        print('  誘導弾 %d px の前・境界・後' % (edge + offset),
              *(hits[edge * 16 + step] for step in (-1, 0, 1)))


if __name__ == '__main__':
    for gun in (11, 13):
        for d, f in ((70, 3), (82, 3), (100, 5), (130, 7)):
            scan(gun, d, f)
