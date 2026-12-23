# ヴァルケン場面 7：画面の横で出る会話（表 $83:9764：1280・1856・2640・3200・7056）が出た時のカメラの横を実機で見る（検証 449 章）
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); W = lambda m, a: struct.unpack_from('<h', m, a)[0]; U = lambda m, a: struct.unpack_from('<H', m, a)[0]
e.load(open('assets/original/romdata/states/st_sc07_play.bin', 'rb').read()); st = 0; pc = 0; H = 45
for f in range(9000):
    m = bytes(e.ram()[0x7E0000]); talk = W(m, 0x1B7A); e.data.memory.assign(0x7E14D4, '<u2', 400); cam = W(m, 0x19CC); st = 0 if cam > pc or talk else st + 1; pc = max(pc, cam); H = 45 + (st // 200) % 4 * 30
    e.step((['A'] if f % 16 < 3 else []) if talk else ['RIGHT'] + (['B'] if f % (H + 30) < H else [])); m = bytes(e.ram()[0x7E0000])
    if W(m, 0x1B7A) and not talk: print('f', f, '会話 %04X' % U(m, 0x6E8), 'カメラの横', W(m, 0x19CC), '自機', W(m, 0x14EC) + W(m, 0x19CC), W(m, 0x14F0) + W(m, 0x19CE))
    if W(m, 0x19CC) > 3300: break
print('終わり f', f, 'カメラ', W(m, 0x19CC), W(m, 0x19CE), '限り', W(m, 0x19C8), W(m, 0x19CA))
