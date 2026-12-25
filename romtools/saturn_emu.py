"""サターンの実機の道具（レイノス2 用）。libretro の本体（Beetle Saturn）を ctypes で直接動かす小さな入れ物。
stable-retro に入っている本体（mednafen_saturn_libretro.so）を使うが、stable-retro の読み込みはこの本体で落ちる（コントローラの情報の扱い）ので、自前で呼ぶ。
BIOS とディスクはリポジトリの外に置く（rom_paths.py）。BIOS のファイル名は本体の決まりで sega_101.bin。
  from saturn_emu import Sat; e = Sat(); e.run(600); e.img().save('/tmp/a.png'); ram = e.ram()   # ram：主記憶の高位側 1 MB（$06000000〜）"""
import ctypes as C, os, numpy as np
from importlib.util import find_spec
from pathlib import Path
from PIL import Image
from rom_paths import ROOT, SATURN_SAVE

CORE = str(Path(find_spec('stable_retro').origin).parent / 'cores/mednafen_saturn_libretro.so')
SYS = os.fsencode(ROOT / 'saturn_sys')
SAVE = os.fsencode(SATURN_SAVE)
DISC = str(ROOT / 'leynos2/Assault Suit Leynos 2 (Japan).cue')
BTN = ['B', 'Y', 'SELECT', 'START', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'A', 'X', 'L', 'R', 'L2', 'R2']   # libretro のパッドの番号の順。サターンの A/B/C/X/Y/Z との対応は本体の決まり（下の KEYS で確かめる）
class GameInfo(C.Structure): _fields_ = [('path', C.c_char_p), ('data', C.c_void_p), ('size', C.c_size_t), ('meta', C.c_char_p)]
class Var(C.Structure): _fields_ = [('key', C.c_char_p), ('value', C.c_char_p)]
class Sat:
    def __init__(s, disc=DISC, opts=None):
        s.L = L = C.CDLL(CORE); s.keys = set(); s.frame = None; s.f = 0; s.opts = {k.encode(): v.encode() for k, v in (opts or {}).items()}; s.asked = []; s.aud = []; s.rec = False   # rec を True にすると、音（2 チャンネル 16 ビット）を aud に集める
        ENV = C.CFUNCTYPE(C.c_bool, C.c_uint, C.c_void_p); VID = C.CFUNCTYPE(None, C.c_void_p, C.c_uint, C.c_uint, C.c_size_t)
        AUD = C.CFUNCTYPE(None, C.c_int16, C.c_int16); AUB = C.CFUNCTYPE(C.c_size_t, C.c_void_p, C.c_size_t); POLL = C.CFUNCTYPE(None); INP = C.CFUNCTYPE(C.c_int16, C.c_uint, C.c_uint, C.c_uint, C.c_uint)
        def env(cmd, data):
            cmd &= 0xFFFF
            if cmd in (9, 31): C.cast(data, C.POINTER(C.c_char_p))[0] = SYS if cmd == 9 else SAVE; return True
            if cmd == 10: s.fmt = C.cast(data, C.POINTER(C.c_int))[0]; return True
            if cmd == 15:
                v = C.cast(data, C.POINTER(Var))[0]; s.asked.append(v.key)
                if v.key in s.opts: v.value = s.opts[v.key]; return True
                return False
            if cmd == 17: C.cast(data, C.POINTER(C.c_bool))[0] = False; return True
            if cmd == 3: C.cast(data, C.POINTER(C.c_bool))[0] = True; return True
            return False
        def vid(data, w, h, pitch):
            if data: s.frame = np.frombuffer(C.string_at(data, pitch * h), np.uint8).reshape(h, pitch)[:, :w * 4].reshape(h, w, 4).copy()
        def inp(port, dev, idx, bid):
            if port: return 0
            if bid == 256: return sum(1 << i for i, b in enumerate(BTN) if b in s.keys)
            return 1 if bid < len(BTN) and BTN[bid] in s.keys else 0
        s._cb = (ENV(env), VID(vid), AUD(lambda a, b: None), AUB(lambda d, n: (s.aud.append(np.frombuffer(C.string_at(d, n * 4), np.int16).copy()) if s.rec else None) or n), POLL(lambda: None), INP(inp))
        L.retro_set_environment(s._cb[0]); L.retro_set_video_refresh(s._cb[1]); L.retro_set_audio_sample(s._cb[2]); L.retro_set_audio_sample_batch(s._cb[3]); L.retro_set_input_poll(s._cb[4]); L.retro_set_input_state(s._cb[5])
        L.retro_init(); L.retro_load_game.restype = C.c_bool; gi = GameInfo(disc.encode(), None, 0, None)
        if not L.retro_load_game(C.byref(gi)): raise RuntimeError('ディスクを読めない')
        L.retro_get_memory_data.restype = C.c_void_p; L.retro_get_memory_size.restype = C.c_size_t; L.retro_serialize_size.restype = C.c_size_t; L.retro_serialize.restype = C.c_bool; L.retro_unserialize.restype = C.c_bool
    def step(s, keys=()): s.keys = set(keys); s.L.retro_run(); s.f += 1
    def run(s, n, keys=()):
        for _ in range(n): s.step(keys)
    def img(s): return Image.fromarray(s.frame[:, :, [2, 1, 0]]) if s.frame is not None else None
    def ram(s, mid=2): p = s.L.retro_get_memory_data(mid); n = s.L.retro_get_memory_size(mid); return C.string_at(p, n) if p and n else b''
    def peek8(s, addr):   # ※ $06000000〜$060FFFFF だけ。それ以外の番地は確かめずに記憶の外を読む
    # 高位側の主記憶（$06000000〜）の 1 バイト。中では 16 ビットごとにバイトが入れかわっているので、番地の下 1 ビットを反転して読む
        return C.string_at(s.L.retro_get_memory_data(2) + 0x100000 + ((addr - 0x06000000) ^ 1), 1)[0]
    def poke8(s, addr, v): C.memmove(s.L.retro_get_memory_data(2) + 0x100000 + ((addr - 0x06000000) ^ 1), bytes([v & 255]), 1)
    def peek16(s, addr): return s.peek8(addr) << 8 | s.peek8(addr + 1)
    def peekL8(s, addr):  # 低位側の主記憶（$00200000〜$002FFFFF）の 1 バイト。peek8 に $06 以外の番地を渡すと記憶の外を読んで落ちる（2026-12-02 に 2 回落ちた）ので、こちらを使う
        assert 0x00200000 <= addr < 0x00300000; return C.string_at(s.L.retro_get_memory_data(2) + ((addr - 0x00200000) ^ 1), 1)[0]
    def peekL16(s, addr): return s.peekL8(addr) << 8 | s.peekL8(addr + 1)
    def save(s): n = s.L.retro_serialize_size(); b = C.create_string_buffer(n); assert s.L.retro_serialize(b, n); return b.raw
    def load(s, st): assert s.L.retro_unserialize(C.create_string_buffer(st, len(st)), len(st))
