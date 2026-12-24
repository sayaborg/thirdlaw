"""検証 583：説明や会話を START で送って場面を始め、10 秒ごとに、流れている音が見本（vsongseg.py の REFS）のどの曲に似ているかを並べる。何も頼まず、画面の写しも残す。 python3 vscenesong.py 状態 秒"""
import sys; sys.path[:0] = ['romtools/scratch/verify', 'romtools']; av = sys.argv[1:]; sys.argv = ['x']
import numpy as np
import vsongseg as S
from vsongref import chroma, HZ
from emu import Emu
from PIL import Image
e = Emu('v'); st, sec = av[0], int(av[1]); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); rate = int(e.em.get_audio_rate()); b = []; n = 0; ck = -1; f = 0; info = []; im = []
while n < sec * rate:
    m = bytes(e.ram()[0x7E0000]); c = m[0x19C2] | m[0x19C3] << 8; halt = m[0x1B7A] or c == ck; ck = c
    if f % 600 == 0: info.append('場面%d 時計%d' % (m[0x19D0], c)); im.append(Image.fromarray(e.em.get_screen()))
    for s in list(range(0x1286, 0x14CA, 0x3A)) + list(range(0x1578, 0x17BC, 0x3A)): e.data.memory.assign(0x7E0000 + s, '<u2', 0)
    e.data.memory.assign(0x7E14D4, '|u1', 255); e.step(['START'] if halt and f % 60 < 4 else []); q = e.em.get_audio(); b.append(q); n += len(q); f += 1
x = np.concatenate(b).astype(float).mean(1); x = np.interp(np.arange(0, len(x) / rate, 1 / HZ), np.arange(len(x)) / rate, x); c = chroma(x)
for i in range(0, len(c) - 100, 100): q = S.like(c[i:i + 100]); print(st, i // 10, '秒', info[min(i // 100, len(info) - 1)], '大きさ', int(np.sqrt((x[i * 1600:(i + 100) * 1600] ** 2).mean())), ' '.join('%s:%.2f' % z for z in sorted(q.items(), key=lambda z: -z[1])[:3]))
w, h = im[0].size; o = Image.new('RGB', (w * len(im), h)); [o.paste(i, (k * w, 0)) for k, i in enumerate(im)]; o.save('/tmp/vss_%s.png' % st)
