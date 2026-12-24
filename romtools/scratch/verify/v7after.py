"""検証 567：ヴァルケン場面 7 の中ボスを倒したあと、半分の速さが続くわけ。ROM の写し（/tmp、すぐ消す。コミットしない）で処理を 1 つずつ抜き、10 f ごとの時計 $19C2 の進みを並べる。
 python3 v7after.py [名前=番地:長さ または 名前=番地:rtl …（＋でつなぐと一緒に抜く）]"""
import sys, os, struct; sys.path[:0] = ['romtools']
import emu
R0 = open(emu.ROM['v'], 'rb').read(); H = len(R0) % 0x8000; B = open('assets/original/romdata/states/st_sc07_boss.bin', 'rb').read()
def off(b, w): return H + (int(b, 16) & 0x7F) * 0x8000 + (int(w, 16) & 0x7FFF)
def run(cut):
    r = bytearray(R0)
    for c in cut.split('+') if cut else []:
        b, w, n = c.split(':'); o = off(b, w)
        if n == 'rtl': r[o] = 0x6B
        else: r[o:o + int(n)] = b'\xea' * int(n)
    p = '/tmp/_v7_%d.sfc' % os.getpid(); open(p, 'wb').write(r); emu.ROM['v'] = p; e = emu.Emu('v'); os.unlink(p); e.load(B); clk = []
    for f in range(280):
        m = bytes(e.ram()[0x7E0000]); W = lambda a: struct.unpack_from('<H', m, a)[0]; e.data.memory.assign(0x7E14D4, '<u2', 256)
        if f == 110:
            for s in range(0x600, 0x1A00, 2):
                if W(s) == 0xB2FC and m[s + 2] == 0x83: e.data.memory.assign(0x7E0000 + s + 0xA, '<u2', 0)
        clk.append(W(0x19C2)); e.step([])
    return ' '.join('%d' % (clk[i + 10] - clk[i]) for i in range(110, 270, 10))
print('倒した f から 10 f ごとの時計の進み'); print('そのまま', run(None))
for a in sys.argv[1:]: n, c = a.split('='); print(n, c, run(c))
