# ヴァルケン：場面を読みこんだ直後の、設定の写し（$1958・$19E6〜$19F0・$1A5A・$1BCE・$1BD0・$198A・$19A0〜$19A4）を出す（検証 525 章）。欄の意味は 363.1 の表。使い方：python3 vscenecfg.py 場面（10 進）。/tmp/vplace_XX.sfc は vplace0.py が作る
import sys, struct; sys.path[:0] = ['romtools']
import emu
sc = int(sys.argv[1]); emu.ROM['v'] = '/tmp/vplace_%02x.sfc' % sc; e = emu.Emu('v'); e.run(1500); A = (0x1958, 0x19E6, 0x19E8, 0x19EA, 0x19EC, 0x19EE, 0x19F0, 0x1A5A, 0x1BCE, 0x1BD0, 0x198A, 0x19A0, 0x19A2, 0x19A4, 0x19D2)
for f in range(700):
    e.step(['START'] if f % 104 < 4 and f < 300 else []); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]
    if W(0x19D0) == sc and W(0x19C2) in (2, 3, 4) or f == 699: print('%2d' % W(0x19D0), '時計 %d' % W(0x19C2), ' '.join('%04X=%04X' % (a, W(a)) for a in A)); break
