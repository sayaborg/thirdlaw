# ヴァルケン：計器の下を流れる文（$84:E22A が作る $82:EC2D）が出る f と文の番地・長さ（検証 464 章）。使い方：python3 vstatmsg.py 状態 f数 キー（+ でつなぐ）[番地=値 …（16 進。毎 f 書く。$7E の中）] [png=置く所（/tmp だけ）]
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
from PIL import Image
st, n, keys = sys.argv[1], int(sys.argv[2]), [k for k in sys.argv[3].split('+') if k and k != '-']; opt = dict(a.split('=') for a in sys.argv[4:]); png = opt.pop('png', None)
e = Emu('v'); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read()); was = 0; t0 = 0; top = None; W = lambda m, a: struct.unpack_from('<H', m, a)[0]
for f in range(n):
    m = bytes(e.ram()[0x7E0000]); s = W(m, 0x1BD2); on = s and W(m, s) in (0xEC2D, 0xEC3A, 0xEC49, 0xEC73); a = W(m, s + 0x2A) if on else 0
    if on and (not was or a < was or a > was + 2): print('f', f, '時計', W(m, 0x19C2), '場面', W(m, 0x19D0), '文 $81:%04X' % a, '盾 %d' % struct.unpack_from('<h', m, 0x14FE), '自機 %04X' % W(m, 0x14CA)); t0 = f; top = a
    if was and not on: print('  消える f', f, '長さ', f - t0, '送った字', (was - top) // 2)
    if on and png and f - t0 == 30: Image.fromarray(e.em.get_screen()).save('%s/msg_%s_%d.png' % (png, st, f))
    was = a if on else 0
    for k, v in opt.items(): e.data.memory.assign(0x7E0000 + int(k, 16), '<u2', int(v, 16))
    k = list(keys)
    if W(m, 0x1B7A): k = ['A'] if f % 16 < 3 else []
    elif 'B' in k and f % 60 > 30: k.remove('B')
    e.step(k)
