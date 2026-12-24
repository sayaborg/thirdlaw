# 面の成功から次の面までの、曲の頼み・音の大きさ・画面の明るさ（検証 562 章）。使い方：python3 -W ignore clearbgm.py v|l|l2 状態 [f 数 [押すボタン]]
#  v：曲の行列 $012F〜（書く位置 $012B）と終わりの待ち $01FE・場面。l：成功の旗 $B750 を立て、$808A を見る。l2：任務の終わりの印 $060FB7FE を立て、CD の曲の番号 $06003A2A を見る
import sys, struct; sys.path[:0] = ['romtools']; import numpy as np
from PIL import Image, ImageStat
g, st = sys.argv[1:3]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 500; key = sys.argv[4].split('+') if len(sys.argv) > 4 else []; T = '/tmp/_cb_%s.png' % st
lum = lambda save: (save(T), round(ImageStat.Stat(Image.open(T).convert('L')).mean[0]))[1]; q = None; vol = []; O = []
if g == 'v':
    from emu import Emu
    e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); shot = e.shot; p = bytes(e.ram()[0x7E0000])[0x12B]
    def tick(f):
        global p
        e.data.memory.assign(0x7E14D4, '<u2', 256); e.step(key); m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; r = []
        while p != m[0x12B]: p = 0x2F if p >= 0x3E else p + 1; r.append('%02X' % m[0x100 + p])
        return ('頼み ' + ','.join(r) if r else '', '待ち%s 場面%d' % ('有' if W(0x1FE) else '無', W(0x1FC) if 0 else W(0x1FA))), np.sqrt((e.em.get_audio().astype(float) ** 2).mean())
elif g == 'l':
    from leynos_watch import emu, mem, w16, D
    e = emu(); e.load(open(D + st + '.bin', 'rb').read()); shot = e.shot
    def tick(f):
        e.data.memory.assign(0xFFB044, '|u1', 16)
        if f == 30: e.data.memory.assign(0xFFB750, '>i2', 1)
        e.step(key); m = mem(e); return ('曲%X' % w16(m, 0x808A), '係%X%04X 旗%d' % (w16(m, 0x8000), w16(m, 0x8002) & 0xFFFF, w16(m, 0xB750))), np.sqrt((e.em.get_audio().astype(float) ** 2).mean())
else:
    import leynos2_weapon_fire as WF
    e = WF.e; WF.load(st + '.st'); e.rec = True; shot = lambda n: e.img().save(n); flag = int(key[0], 16) if key else 1
    def tick(f):
        e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 188)
        if f == 30: e.poke8(0x060FB7FE, flag >> 8); e.poke8(0x060FB7FF, flag & 255)
        e.step([]); a = np.concatenate(e.aud).astype(float) if e.aud else np.zeros(2); e.aud = []; return ('曲%X' % e.peek16(0x06003A2A), '印%X' % e.peek16(0x060FB7FE)), np.sqrt((a ** 2).mean())
for f in range(N):
    v, a = tick(f); vol.append(a)
    if v != q or f % 60 == 0: print(f, *v, '音量%d' % np.mean(vol[-20:]), '明るさ%d' % lum(shot), flush=True)
    q = v
