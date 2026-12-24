"""検証 633：l2equip.py が残した任務の主記憶から、機体の動きの値を並べて読む。
  python3 l2bodyvals.py 主記憶.bin …"""
import sys, os
w = lambda m, o: int.from_bytes(m[o:o + 2], 'big'); s = lambda v: v - 65536 if v > 32767 else v
print('名前 耐久 歩き ダッシュ ダッシュの加速 後ろダッシュ 跳び（小） 跳び（大） 重さ 熱（跳びのあと・噴射）  （速さは px/f）')
for p in sys.argv[1:]:
    m = open(p, 'rb').read(); g = lambda a: s(w(m, a - 0x6000000))
    print(os.path.basename(p), w(m, 0x189A8), g(0x0602536A) / 256, round(g(0x0602537A) / 256, 3), g(0x0602537C), round(g(0x0602537E) / 256, 3), round(-g(0x06025326) / 256, 3), round(-g(0x06025328) / 256, 3), g(0x0602532C), g(0x060252DA), g(0x060252F2))
