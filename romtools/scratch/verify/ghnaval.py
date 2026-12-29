"""ガンハザード：ナヴァル要塞の崖（デバッグの面 4-4）を通す：ghnaval.py（引数無し。始めの状態 /tmp/ghnaval_in.st が無ければ作って終わるので、もう一度動かす）
位置を書いて崖を登り、頂上のボス（ヴァルチャー）と戦う。回転翼（別の枠。耐久 1024）を壊すと、脚の旗 $2E に 1000 が立ち、もう飛ばない。状態を /tmp/ghnaval_*.st、会話を /tmp/ghnaval_talk.npy に残す"""
import os, sys
from ghgale import lift
from ghhorn import idle
from ghplay import Play, cam, two, u
from gunhazard import WRAM, Game

IN = '/tmp/ghnaval_in.st'; BODY, ROTOR = 0xBDBF, 0xBE0B
slot = lambda p, d: next((a for a in range(0xE80, 0x1340, 0x40) if u(p.w(), a) and u(p.w(), a + 0x30) == d), None)


if __name__ == '__main__':
    if not os.path.exists(IN):
        g = Game(); e = g.e; step, seen = e.step, set()
        def watch(keys):   # 面を読みこむ間に頼まれる曲も残す
            step(keys); w = e.ram()[WRAM]; k = '%02X' % w[0x1F01]
            if w[0x1F00] == 0x10 and w[0x1F01] and k not in seen: seen.add(k); open(f'/tmp/ghnaval_{k}.st', 'wb').write(e.save()); print('曲', k)
        e.step = watch; g.start(0, '4-4', marks=0xFF, wait=400); open(IN, 'wb').write(e.save()); sys.exit()
    p = Play(IN, 'ghnaval'); idle(p, 300); p.save('foot'); print('始め', cam(p.w()))
    for y in range(1940, 170, -5): p.guard(); lift(p, 608, y); p.step([])
    for x in range(608, 1100, 5): p.guard(); lift(p, x, 190); p.step([])
    for f in range(1500):
        p.guard(); p.step(p.talk() or [])
        if u(p.w(), 0x1CE4) >= 8: break
    p.save('boss'); print('ボス', p.f, hex(slot(p, BODY) or 0), hex(slot(p, ROTOR) or 0)); idle(p, 400)
    p.put(slot(p, ROTOR) + 0x24, 0); idle(p, 300); print('翼の後の旗', hex(u(p.w(), slot(p, BODY) + 0x2E)))
    p.put(slot(p, BODY) + 0x24, 0); idle(p, 500); p.sheet()
