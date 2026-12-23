"""ヴァルケン：計器の下を流れる知らせの文（$81:A5EE〜。出す道具 $84:E22A。検証 464.2・465.3）を取り出す。出力は assets/original/text/valken_notes.json（番地 → 文。原作の文）
使い方：python3 romtools/valken_notes.py（ROM の場所は VALKEN_ROM）
文の形：1 字 2 バイト。$2001〜 が数字、$200B〜 が英字、0 が空き、$FFFF で終わり。"""
import json, os, struct
ROM = os.environ.get('VALKEN_ROM', '/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc')
r = open(ROM, 'rb').read(); base = 0x8000   # バンク $81
AT = [0xA5EE, 0xA61C, 0xA65E, 0xA680, 0xA6CE, 0xA6E8, 0xA702, 0xA71C, 0xA740, 0xA768, 0xA796, 0xA7C0, 0xA7DA, 0xA7F4, 0xA80E, 0xA828]
def text(a):
    s = ''
    while True:
        c = struct.unpack_from('<H', r, base + a - 0x8000)[0]; a += 2
        if c == 0xFFFF: return s.rstrip()
        s += ' ' if c == 0 else chr(c - 0x2001 + 48) if c < 0x200B else chr(c - 0x200B + 65)
out = {'%04X' % a: text(a) for a in AT}
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'text', 'valken_notes.json')
json.dump(out, open(p, 'w'), indent=1); print(len(out), '文')
