"""ヴァルケン：配置表の種類の物を、原作の「出す処理」（$84 の種類ごとの番地。kinds.json の spawn）を読みながら主記憶に直接置く（解析 82）。
原作が配置表から物を出すときと同じ手順をなぞる：空きの枠を探す → ひな形（$83、0x12 バイト）を写す → +12〜+24 を 0 にする →
処理の続きの「LDA $0012 → STA $22」などの書きこみを、そのまま行う。

  from valken_put import put
  put(e, 0x24, x=200, y=112, sub=0)   # x・y は画面の位置（配置表の値からカメラを引いた物。出す処理が受け取るのと同じ）

読む命令は、出す処理で使われている物だけ：JSR（枠探し $810B・$81AE・$81C5・$81DC・$81F3・$8169、ひな形 $827B・$82A4。ほかの $84 の中の JSR は中へ入って読む）、
LDX/LDY/LDA の即値と $00xx、LDA long,X、STA/STZ の直接、LDA $xxxx,Y（表）、CPY・BNE・BEQ・BCS・CLC・RTS、自前の枠探しの輪（LDX → SBC #$3A → CPX → BEQ → LDA $0000,X → BNE）。
知らない命令に当たったら止めて知らせる（黙って違う物を置かない）。
"""
import struct, json, os

from emu import ROM
_rom = None
def rom():
    global _rom
    if _rom is None: _rom = open(ROM['v'], 'rb').read()
    return _rom
lo = lambda b, a: ((b & 0x7f) << 15) | (a & 0x7fff)
rb = lambda b, a: rom()[lo(b, a)]
rw = lambda b, a: rom()[lo(b, a)] | (rom()[lo(b, a) + 1] << 8)
KINDS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'romdata', 'scenes', 'kinds.json')))
FIND = {0x81AE: [(0x1286, 0x14CA)], 0x81C5: [(0x14CA, 0x1504)], 0x81DC: [(0x1504, 0x1578)], 0x81F3: [(0x1578, 0x17BC)], 0x8169: [(0x088E, 0x1008)],
        0x810B: [(0x17BC, 0x1952), (0x088E, 0x1008)]}   # 枠探し：探す範囲（順に）

def put(e, kind, x, y, sub=0, idx=0, log=False):
    ram = e.ram()[0x7e0000]
    r16 = lambda a: struct.unpack_from('<H', ram, a)[0]
    def w16(a, v): e.data.memory.assign(0x7E0000 + a, '|u1', v & 255); e.data.memory.assign(0x7E0000 + a + 1, '|u1', (v >> 8) & 255)
    mem = {0x12: x & 0xFFFF, 0x14: y & 0xFFFF, 0x16: sub, 0x18: idx}   # 出す処理が受け取る $0012〜$0018
    pc = KINDS[str(kind)]['spawn']; A = X = Y = D = 0; slot = None; C = 0; Z = 0; stack = []
    for _ in range(200):
        op = rb(0x84, pc)
        if op == 0x20:   # JSR
            t = rw(0x84, pc + 1)
            if t in FIND:
                slot = next((a for s, end in FIND[t] for a in range(s, end, 0x3A) if r16(a) == 0), None); C = slot is None; X = slot or 0
            elif t in (0x827B, 0x82A4):
                for i in range(0, 0x12, 2): w16(X + i, rw(0x83, Y + i))
                for f in (0x12, 0x14, 0x16, 0x18, 0x1A, 0x1C, 0x1E, 0x20, 0x24): w16(X + f, 0)
                if t == 0x82A4: D = X   # $82A4 は D を新しい枠にして戻る（PHX・PHD … PLX・PLD）
            else: stack.append(pc + 3); pc = t; continue   # ほかの JSR は、その中の命令も同じように読む（戻り先を積む）
            pc += 3
        elif op == 0xA2: X = rw(0x84, pc + 1); Z = X == 0; pc += 3          # LDX #
        elif op == 0xA0: Y = rw(0x84, pc + 1); Z = Y == 0; pc += 3                      # LDY #
        elif op == 0xA9: A = rw(0x84, pc + 1); Z = A == 0; pc += 3          # LDA #
        elif op == 0xAD: t = rw(0x84, pc + 1); A = mem[t] if t in mem else r16(t); Z = A == 0; pc += 3   # LDA $00xx
        elif op == 0xAE: X = mem.get(rw(0x84, pc + 1), 0); Z = X == 0; pc += 3   # LDX $00xx
        elif op == 0xBF: A = rw(rb(0x84, pc + 3), rw(0x84, pc + 1) + X); Z = A == 0; pc += 4   # LDA long,X
        elif op == 0xAC: Y = mem.get(rw(0x84, pc + 1), 0); Z = Y == 0; pc += 3   # LDY $00xx
        elif op == 0xB9: A = rw(0x83, rw(0x84, pc + 1) + Y); Z = A == 0; pc += 3  # LDA $xxxx,Y（表は $83）
        elif op == 0xBD: t = (rw(0x84, pc + 1) + X) & 0xFFFF; A = rw(0x83, t) if t >= 0x8000 else r16(t); Z = A == 0; pc += 3  # LDA $xxxx,X（表は $83、枠は主記憶）
        elif op == 0xE8: X = (X + 1) & 0xFFFF; Z = X == 0; pc += 1           # INX
        elif op == 0x85: w16(D + rb(0x84, pc + 1), A); pc += 2              # STA dp（D は枠）
        elif op == 0x64: w16(D + rb(0x84, pc + 1), 0); pc += 2              # STZ dp
        elif op == 0x9D: w16(X + rw(0x84, pc + 1), A); pc += 3              # STA $xxxx,X
        elif op == 0x9E: w16(X + rw(0x84, pc + 1), 0); pc += 3              # STZ $xxxx,X
        elif op == 0x8A: A = X; Z = A == 0; pc += 1                                      # TXA
        elif op == 0xAA: X = A; Z = X == 0; pc += 1                                      # TAX
        elif op == 0x38: C = 1; pc += 1                                      # SEC
        elif op == 0x18: C = 0; pc += 1                                      # CLC
        elif op == 0xE9: A = (A - rw(0x84, pc + 1)) & 0xFFFF; Z = A == 0; pc += 3       # SBC #（C＝1 の前提）
        elif op == 0xE0: Z = X == rw(0x84, pc + 1); pc += 3                 # CPX #
        elif op == 0xC0: Z = Y == rw(0x84, pc + 1); pc += 3                 # CPY #
        elif op in (0xB0, 0xF0, 0xD0):                                       # BCS BEQ BNE
            d = rb(0x84, pc + 1); d = d - 256 if d >= 128 else d
            go = (op == 0xB0 and C) or (op == 0xF0 and Z) or (op == 0xD0 and not Z)
            pc = pc + 2 + (d if go else 0)
            if op == 0xB0 and go: return None
        elif op == 0x60 and stack: pc = stack.pop()                          # 中の RTS：呼んだ所へ戻る
        elif op == 0x60:
            if slot is None: slot = D or X
            if log: print('置いた 種類 %02X 枠 %04X 処理 %04X' % (kind, slot, r16(slot) if slot else 0))
            return slot
        elif op == 0x22 and rb(0x84, pc + 3) == 0x84: stack.append(pc + 4); pc = rw(0x84, pc + 1)   # JSL（$84 の中だけ）
        elif op == 0x6B and stack: pc = stack.pop()                          # RTL
        elif op == 0xA5: ram = e.ram()[0x7e0000]; A = r16(D + rb(0x84, pc + 1)); Z = A == 0; pc += 2   # LDA dp
        elif op == 0xE6: ram = e.ram()[0x7e0000]; w16(D + rb(0x84, pc + 1), (r16(D + rb(0x84, pc + 1)) + 1) & 0xFFFF); pc += 2   # INC dp
        elif op == 0x86: w16(D + rb(0x84, pc + 1), X); pc += 2               # STX dp
        elif op == 0x0A: C = A >> 15; A = (A << 1) & 0xFFFF; Z = A == 0; pc += 1        # ASL
        elif op == 0x29: A &= rw(0x84, pc + 1); Z = A == 0; pc += 3          # AND #
        elif op == 0x69: A += rw(0x84, pc + 1) + C; C = A >> 16; A &= 0xFFFF; Z = A == 0; pc += 3   # ADC #
        elif op == 0x6D: A += r16(rw(0x84, pc + 1)) + C; C = A >> 16; A &= 0xFFFF; Z = A == 0; pc += 3   # ADC $xxxx
        elif op == 0x8D: w16(rw(0x84, pc + 1), A); pc += 3                   # STA $xxxx
        else: raise RuntimeError('知らない命令 %02X（$84:%04X）' % (op, pc))
    raise RuntimeError('終わらない')
