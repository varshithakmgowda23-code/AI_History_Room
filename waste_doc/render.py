"""Render the 3-minute documentary: Ken-Burns cinematic motion on stills, crossfades,
on-screen typography, narration + ducked music.  Output 1920x1080, 30 fps, H.264/AAC."""
import os, sys, subprocess, wave, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(ROOT, "images")
AUD = os.path.join(ROOT, "audio")
FF = os.path.join(ROOT, ".venv/lib/python3.11/site-packages/imageio_ffmpeg/binaries/ffmpeg-macos-aarch64-v9.0")
W, H, FPS, TOTAL = 1920, 1080, 30, 180.0
SR = 44100
XF = 1.0                      # crossfade seconds
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "Institutional_Waste_Management_Documentary.mp4")
PREVIEW = os.environ.get("PREVIEW")  # e.g. "12,40,70" -> writes stills instead of video

AV = "/System/Library/Fonts/Avenir Next.ttc"
def font(size, idx):  # 0 Bold, 2 DemiBold, 5 Medium, 7 Regular, 8 Heavy
    return ImageFont.truetype(AV, size, index=idx)

GREEN, BLUE, YELLOW, RED, TEAL, WHITE = (76, 175, 80), (52, 132, 228), (245, 196, 40), (229, 72, 77), (38, 166, 154), (255, 255, 255)

# ----------------------------------------------------------------- shot list
# (image, motion, kicker, label, accent)
SCENES = [
 ("s1", None, [
   ("s1_01", "zoom_in", None, None, GREEN),
   ("s1_02", "pan_right", None, None, GREEN),
   ("s1_03", "zoom_in", "CANTEENS", "Everyday waste generation", GREEN),
   ("s1_04", "pan_left", "HOSPITALS", "Healthcare institutions", TEAL),
   ("s1_05", "zoom_out", "OFFICES", "Administrative waste", BLUE),
 ]),
 ("s2", "SOURCES AND TYPES OF WASTE", [
   ("s2_01", "zoom_in", "CANTEEN", "Biodegradable Waste", GREEN),
   ("s2_02", "pan_right", "CLASSROOM", "Recyclable Waste", BLUE),
   ("s2_03", "zoom_in", "LABORATORY", "Hazardous Waste", RED),
   ("s2_04", "pan_left", "OFFICE", "Electronic Waste", YELLOW),
   ("s2_05", "zoom_out", "GARDEN", "Garden Waste", GREEN),
   ("s2_06", "zoom_in", "HOSPITAL", "Biomedical and Hazardous Waste", RED),
 ]),
 ("s3", "WASTE SEGREGATION", [
   ("s3_01", "zoom_in", "COLOUR-CODED BINS", "Separate bins for separate waste", GREEN),
   ("s3_02", "pan_right", "GREEN BIN", "Wet biodegradable waste", GREEN),
   ("s3_03", "zoom_in", "BLUE BIN", "Dry recyclable waste", BLUE),
   ("s3_04", "pan_left", "DESIGNATED CONTAINERS", "Biomedical and hazardous waste", YELLOW),
   ("s3_06", "zoom_in", "WARNING", "Mixed waste causes contamination", RED),
   ("s3_05", "zoom_out", None, None, GREEN),
 ]),
 ("s4", "WASTE COLLECTION AND TRANSPORTATION", [
   ("s4_01", "zoom_in", "COLLECTION", "Waste collected from designated bins", GREEN),
   ("s4_02", "pan_right", "TRANSPORTATION", "Separate carts for each category", BLUE),
   ("s4_03", "pan_left", "BIOMEDICAL WASTE", "Closed, dedicated trolleys", YELLOW),
   ("s4_04", "zoom_out", "STORAGE", "Designated storage and processing area", TEAL),
 ]),
 ("s5", "WASTE TREATMENT AND RECYCLING", [
   ("s5_01", "zoom_in", "COMPOSTING", "Food and vegetable waste", GREEN),
   ("s5_02", "zoom_in", "COMPOSTING", "Nutrient-rich compost", GREEN),
   ("s5_03", "pan_right", "PAPER RECYCLING", "Collected and shredded", BLUE),
   ("s5_04", "zoom_out", "PAPER RECYCLING", "Converted into new paper products", BLUE),
   ("s5_05", "pan_left", "PLASTIC RECYCLING", "Sorted, cleaned and recycled", BLUE),
   ("s5_06", "zoom_in", "E-WASTE MANAGEMENT", "Collected separately", YELLOW),
   ("s5_08", "pan_right", "E-WASTE MANAGEMENT", "Authorised e-waste recyclers", YELLOW),
   ("s5_07", "zoom_in", "BIOMEDICAL WASTE", "Sealed and sent to authorised facilities", RED),
 ]),
 ("s6", "FINAL DISPOSAL AND REUSE", [
   ("s6_01", "zoom_in", "REUSE", "Compost enriches campus gardens", GREEN),
   ("s6_02", "zoom_in", "REUSE", "Healthy plants, healthy soil", GREEN),
   ("s6_03", "pan_right", "RECOVERY", "Recyclables to authorised facilities", BLUE),
   ("s6_04", "zoom_out", "SAFE DISPOSAL", "No open dumping. No burning.", TEAL),
 ]),
 ("s7", "TOWARDS A ZERO-WASTE CAMPUS", [
   ("s7_01", "zoom_in", None, None, GREEN),
   ("s7_02", "pan_right", "COLLECTIVE RESPONSIBILITY", "Students and staff working together", GREEN),
   ("s7_03", "pan_left", "CLEAN CAMPUS", "Every effort counts", TEAL),
   ("s7_04", "zoom_slow", None, None, GREEN),
 ]),
]

# Draft fallbacks while some generated stills are unavailable.
FALLBACK = {
 "s1_03": "s3_02", "s1_04": "s3_04", "s1_05": "s5_03", "s2_01": "s3_02", "s2_02": "s3_03",
 "s2_03": "s3_04", "s2_04": "s5_03", "s2_05": "s6_01", "s2_06": "s3_04", "s3_05": "s7_02",
 "s3_06": "s3_01", "s4_01": "s3_01", "s4_02": "s7_02", "s4_03": "s3_04", "s4_04": "s5_05",
 "s5_01": "s6_01", "s5_02": "s6_02", "s5_06": "s5_03", "s5_07": "s3_04", "s5_08": "s5_05",
 "s6_03": "s5_05", "s6_04": "s1_01", "s7_03": "s1_02", "s7_04": "s7_01",
}

def find_img(key):
    for ext in (".png", ".jpg", ".jpeg", ".webp"):
        p = os.path.join(IMG, key + ext)
        if os.path.exists(p):
            return p
    return None

# ----------------------------------------------------------------- audio
def decode(path):
    raw = subprocess.run([FF, "-v", "error", "-i", path, "-f", "s16le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).reshape(-1, 2).astype(np.float32) / 32768

def trim(x, thr=0.004):
    e = np.abs(x).max(1)
    idx = np.where(e > thr)[0]
    return x[max(0, idx[0] - 400): idx[-1] + 2000] if len(idx) else x

voices = {s[0]: trim(decode(os.path.join(AUD, s[0] + ".mp3"))) for s in SCENES}
vdur = {k: len(v) / SR for k, v in voices.items()}

# Scene layout: narration-driven, total exactly 180 s.
LEAD = {"s1": 2.2}
DEFAULT_LEAD, TAIL = 0.9, 0.9
FINAL_HOLD = 4.2   # seconds after last narration for final text card
need = sum(LEAD.get(k, DEFAULT_LEAD) + vdur[k] + TAIL for k in vdur) - TAIL + FINAL_HOLD
slack = TOTAL - need
print("narration total %.1fs, layout need %.1fs, slack %.1fs" % (sum(vdur.values()), need, slack))
if slack < 0:
    raise SystemExit("Narration too long for 180 s – increase TTS rate.")
extra = slack / 6.0   # distribute evenly into scenes 1-6
scene_start, voice_start, t = {}, {}, 0.0
for k in vdur:
    scene_start[k] = t
    voice_start[k] = t + LEAD.get(k, DEFAULT_LEAD)
    t = voice_start[k] + vdur[k] + TAIL + (extra if k != "s7" else 0)
keys = list(vdur)
scene_end = {k: (scene_start[keys[i + 1]] if i + 1 < len(keys) else TOTAL) for i, k in enumerate(keys)}
for k in keys:
    print(f"{k}: scene {scene_start[k]:6.2f}-{scene_end[k]:6.2f}  voice {voice_start[k]:6.2f}-{voice_start[k]+vdur[k]:6.2f}")

def build_audio(path):
    n = int(TOTAL * SR)
    voice = np.zeros((n, 2), np.float32)
    for k, v in voices.items():
        a = int(voice_start[k] * SR)
        voice[a:a + len(v)] += v[: n - a]
    voice *= 0.92 / max(1e-6, np.abs(voice).max())
    with wave.open(os.path.join(AUD, "music.wav")) as w:
        music = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768
    music = music[:n] if len(music) >= n else np.pad(music, ((0, n - len(music)), (0, 0)))
    # ducking envelope from voice activity (smoothed)
    env = np.abs(voice).max(1)
    hop = 441
    blocks = env[: n // hop * hop].reshape(-1, hop).max(1)
    active = (blocks > 0.02).astype(np.float32)
    k = np.ones(60) / 60      # ~0.6 s hold
    active = np.clip(np.convolve(active, k, "same") * 3, 0, 1)
    sm = np.zeros_like(active); a = 0.0
    for i, v in enumerate(active):
        a += (v - a) * (0.25 if v > a else 0.04)
        sm[i] = a
    gain_blocks = 0.34 - 0.21 * sm          # 0.34 (no voice) -> 0.13 (under narration)
    gain = np.repeat(gain_blocks, hop)
    gain = np.pad(gain, (0, n - len(gain)), mode="edge")[:, None]
    mix = voice + music * gain
    tt = np.arange(n) / SR
    mix *= np.clip((TOTAL - tt) / 2.0, 0, 1)[:, None]
    mix *= 0.97 / np.abs(mix).max()
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())

# ----------------------------------------------------------------- images
SRC_W, SRC_H = int(W * 1.18), int(H * 1.18)
_cache = {}
def load(key):
    path = find_img(key) or find_img(FALLBACK.get(key, "")) or find_img("s1_01")
    if path in _cache:
        return _cache[path]
    im = Image.open(path).convert("RGB")
    # cover-crop to 16:9
    r = im.width / im.height
    if r > 16 / 9:
        nw = int(im.height * 16 / 9); im = im.crop(((im.width - nw) // 2, 0, (im.width + nw) // 2, im.height))
    elif r < 16 / 9:
        nh = int(im.width * 9 / 16); im = im.crop((0, (im.height - nh) // 2, im.width, (im.height + nh) // 2))
    im = im.resize((SRC_W, SRC_H), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=2.0, percent=55, threshold=2))
    # consistent documentary grade: gentle contrast, slightly reduced saturation, warm tint
    im = ImageEnhance.Contrast(im).enhance(1.06)
    im = ImageEnhance.Color(im).enhance(0.94)
    arr = np.asarray(im).astype(np.float32)
    arr[..., 0] *= 1.02; arr[..., 2] *= 0.97
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    _cache[path] = im
    return im

def ease(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x) * 0.6 + x * 0.4

def box_for(motion, p):
    e = ease(p)
    full_w, full_h = SRC_W, SRC_H
    if motion == "zoom_in":
        s = 1.0 + 0.13 * e; cx, cy = 0.5, 0.5
    elif motion == "zoom_slow":
        s = 1.0 + 0.08 * e; cx, cy = 0.5, 0.48
    elif motion == "zoom_out":
        s = 1.14 - 0.13 * e; cx, cy = 0.5, 0.5
    elif motion == "pan_right":
        s = 1.08; cx, cy = 0.42 + 0.16 * e, 0.5
    elif motion == "pan_left":
        s = 1.08; cx, cy = 0.58 - 0.16 * e, 0.5
    else:
        s = 1.05; cx, cy = 0.5, 0.5
    bw, bh = full_w / s, full_h / s
    x0 = min(max(cx * full_w - bw / 2, 0), full_w - bw)
    y0 = min(max(cy * full_h - bh / 2, 0), full_h - bh)
    return (x0, y0, x0 + bw, y0 + bh)

def render_shot(key, motion, p):
    return load(key).transform((W, H), Image.EXTENT, box_for(motion, p), Image.BICUBIC)

# vignette mask
yy, xx = np.mgrid[0:H, 0:W]
d = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
VIG = Image.fromarray((np.clip(1 - (d - 0.75) * 0.55, 0.62, 1.0) * 255).astype(np.uint8), "L")
BLACK = Image.new("RGB", (W, H), (0, 0, 0))

# ----------------------------------------------------------------- typography layers
def text_w(dr, s, f, sp=0):
    return dr.textlength(s, font=f) + sp * max(0, len(s) - 1)

def draw_spaced(dr, xy, s, f, fill, sp=0):
    x, y = xy
    if sp == 0:
        dr.text((x, y), s, font=f, fill=fill); return
    for ch in s:
        dr.text((x, y), ch, font=f, fill=fill); x += dr.textlength(ch, font=f) + sp

def shadowed(layer_size, draw_fn, blur=6, shadow_alpha=150):
    """draw_fn(draw, fill) draws text; returns RGBA with soft shadow."""
    txt = Image.new("RGBA", layer_size, (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(txt))
    a = txt.split()[3]
    sh = Image.new("RGBA", layer_size, (0, 0, 0, 0))
    sh.putalpha(a.point(lambda v: v * shadow_alpha // 255).filter(ImageFilter.GaussianBlur(blur)))
    out = Image.new("RGBA", layer_size, (0, 0, 0, 0))
    out.alpha_composite(sh, (3, 4)); out.alpha_composite(txt)
    return out

def grad_band(h, top_alpha, bottom_alpha):
    col = np.linspace(top_alpha, bottom_alpha, h)[:, None].repeat(W, 1)
    img = Image.new("RGBA", (W, h), (0, 0, 0, 0)); img.putalpha(Image.fromarray(col.astype(np.uint8)))
    return img

def layer_title():
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    # soft dark centre glow for legibility
    yy2, xx2 = np.mgrid[0:H, 0:W]
    m = np.exp(-(((xx2 - W / 2) / (W * 0.42)) ** 2 + ((yy2 - H / 2) / (H * 0.30)) ** 2) * 1.2) * 165
    L.putalpha(Image.fromarray(m.astype(np.uint8)))
    f1, f2, fk = font(80, 0), font(44, 5), font(26, 2)
    def fn(dr):
        k = "AN EDUCATIONAL DOCUMENTARY"
        draw_spaced(dr, ((W - text_w(dr, k, fk, 7)) / 2, 382), k, fk, (200, 230, 201, 255), 7)
        t1 = "INSTITUTIONAL WASTE MANAGEMENT"
        draw_spaced(dr, ((W - text_w(dr, t1, f1, 3)) / 2, 436), t1, f1, WHITE + (255,), 3)
        dr.rectangle((W / 2 - 160, 567, W / 2 + 160, 571), fill=GREEN + (255,))
        t2 = "Towards a Cleaner and Sustainable Future"
        dr.text(((W - text_w(dr, t2, f2)) / 2, 592), t2, font=f2, fill=(235, 235, 235, 255))
    L.alpha_composite(shadowed((W, H), fn))
    return L, (0, 0)

def layer_chapter(num, title):
    f1, f2 = font(30, 0), font(34, 2)
    w = 1300; h = 90
    L = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    tmp = ImageDraw.Draw(L)
    tw = int(90 + text_w(tmp, title, f2, 3) + 34)
    tmp.rounded_rectangle((-4, 8, tw, 82), radius=10, fill=(12, 16, 14, 150))
    def fn(dr):
        dr.rectangle((0, 18, 6, 72), fill=GREEN + (255,))
        draw_spaced(dr, (24, 22), f"{num:02d}", f1, (165, 214, 167, 255), 2)
        draw_spaced(dr, (90, 19), title, f2, WHITE + (255,), 3)
    L.alpha_composite(shadowed((w, h), fn, blur=5, shadow_alpha=200))
    return L, (90, 70)

def layer_lower(kicker, label, accent):
    fk, fl = font(26, 0), font(46, 2)
    tmp = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    tw = max(text_w(tmp, label, fl), text_w(tmp, kicker or "", fk, 4))
    bw, bh = int(tw + 90), (128 if kicker else 96)
    L = Image.new("RGBA", (bw, bh), (0, 0, 0, 0))
    dr = ImageDraw.Draw(L)
    dr.rounded_rectangle((0, 0, bw - 1, bh - 1), radius=10, fill=(12, 16, 14, 165))
    dr.rounded_rectangle((0, 0, 9, bh - 1), radius=4, fill=accent + (255,))
    if kicker:
        draw_spaced(dr, (40, 18), kicker, fk, accent + (255,), 4)
        dr.text((40, 50), label, font=fl, fill=WHITE + (255,))
    else:
        dr.text((40, 18), label, font=fl, fill=WHITE + (255,))
    return L, (90, H - 110 - bh)

def layer_banner(line1, line2, accent=GREEN, size1=74, size2=40):
    L = grad_band(H, 0, 0)
    yy2, xx2 = np.mgrid[0:H, 0:W]
    m = np.exp(-(((xx2 - W / 2) / (W * 0.5)) ** 2 + ((yy2 - H / 2) / (H * 0.26)) ** 2) * 1.1) * 175
    L.putalpha(Image.fromarray(m.astype(np.uint8)))
    f1, f2 = font(size1, 0), font(size2, 5)
    def fn(dr):
        y = H / 2 - (size1 + (size2 + 40 if line2 else 0)) / 2 - 10
        draw_spaced(dr, ((W - text_w(dr, line1, f1, 3)) / 2, y), line1, f1, WHITE + (255,), 3)
        if line2:
            yl = y + size1 + 26
            dr.rectangle((W / 2 - 120, yl, W / 2 + 120, yl + 4), fill=accent + (255,))
            draw_spaced(dr, ((W - text_w(dr, line2, f2, 3)) / 2, yl + 22), line2, f2, (240, 240, 240, 255), 3)
    L.alpha_composite(shadowed((W, H), fn))
    return L, (0, 0)

def layer_final():
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    yy2, xx2 = np.mgrid[0:H, 0:W]
    m = np.exp(-(((xx2 - W / 2) / (W * 0.5)) ** 2 + ((yy2 - H / 2) / (H * 0.32)) ** 2) * 1.0) * 185
    L.putalpha(Image.fromarray(m.astype(np.uint8)))
    f1, f2 = font(84, 0), font(48, 2)
    def fn(dr):
        a = "LESS WASTE. MORE RESPONSIBILITY."
        b = "BUILDING A SUSTAINABLE FUTURE."
        draw_spaced(dr, ((W - text_w(dr, a, f1, 3)) / 2, 432), a, f1, WHITE + (255,), 3)
        dr.rectangle((W / 2 - 150, 548, W / 2 + 150, 552), fill=GREEN + (255,))
        draw_spaced(dr, ((W - text_w(dr, b, f2, 6)) / 2, 576), b, f2, (200, 230, 201, 255), 6)
    L.alpha_composite(shadowed((W, H), fn))
    return L, (0, 0)

# ----------------------------------------------------------------- timeline
shots = []     # dicts: key, motion, start, end(with overlap)
texts = []     # (start, end, layer, pos, fade)
for si, (sk, chap, sl) in enumerate(SCENES):
    s0, s1 = scene_start[sk], scene_end[sk]
    n = len(sl)
    if sk == "s7":   # give the final shot extra time for the closing card
        final_len = FINAL_HOLD + 6.5
        seg = [(s1 - final_len - s0) / (n - 1)] * (n - 1) + [final_len]
    else:
        seg = [(s1 - s0) / n] * n
    t = s0
    for i, (key, motion, kick, lab, acc) in enumerate(sl):
        st, en = t, t + seg[i]
        shots.append(dict(key=key, motion=motion, start=st, cut=en))
        if lab:
            delay = 6.4 if key == "s5_01" else 0.9   # first s5 shot carries the RRRR banner
            texts.append((st + delay, en - 0.5, layer_lower(kick, lab, acc), 0.45))
        t = en
    if chap:
        texts.append((s0 + 0.8, s0 + 5.0, layer_chapter(si + 1, chap), 0.5))

# special overlays
texts.append((0.8, 8.6, layer_title(), 0.9))
texts.append((scene_end["s3"] - seg_len if (seg_len := (scene_end["s3"] - scene_start["s3"]) / 6) else 0,
              scene_end["s3"] - 0.4, layer_banner("SEGREGATE AT SOURCE", "NEVER MIX DIFFERENT WASTE STREAMS", GREEN), 0.6))
texts.append((scene_start["s5"] + 0.9, scene_start["s5"] + 6.0,
              layer_banner("REDUCE – REUSE – RECYCLE – RECOVER", None, GREEN, size1=70), 0.6))
texts.append((voice_start["s7"] + vdur["s7"] - 4.0, TOTAL - 0.2, layer_final(), 1.0))
for i, s in enumerate(shots):
    s["end"] = s["cut"] + (XF if i + 1 < len(shots) else 0)
    s["fade_in"] = XF if i > 0 else 0

def frame_at(t):
    act = [s for s in shots if s["start"] <= t < s["end"]] or [shots[-1]]
    def r(s):
        return render_shot(s["key"], s["motion"], (t - s["start"]) / (s["end"] - s["start"]))
    img = r(act[0])
    if len(act) > 1:
        b = act[1]
        a = (t - b["start"]) / XF
        a = a * a * (3 - 2 * a)
        img = Image.blend(img, r(b), a)
    img = Image.composite(img, BLACK, VIG)
    img = img.convert("RGBA")
    for (st, en, (layer, pos), fd) in texts:
        if st <= t < en:
            a = min(1.0, (t - st) / fd, (en - t) / fd)
            if a <= 0:
                continue
            if a < 1:
                la = layer.copy(); la.putalpha(layer.split()[3].point(lambda v, a=a: int(v * a)))
            else:
                la = layer
            img.alpha_composite(la, pos)
    img = img.convert("RGB")
    # global fade from / to black
    g = min(1.0, t / 1.2, (TOTAL - t) / 1.6)
    if g < 1:
        img = Image.blend(BLACK, img, max(g, 0))
    return img

if PREVIEW:
    os.makedirs(os.path.join(ROOT, "preview"), exist_ok=True)
    for ts in PREVIEW.split(","):
        frame_at(float(ts)).save(os.path.join(ROOT, "preview", f"t{float(ts):06.1f}.jpg"), quality=88)
    print("previews written"); sys.exit()

audio_path = os.path.join(AUD, "final_mix.wav")
build_audio(audio_path)
cmd = [FF, "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
       "-i", audio_path, "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
       "-profile:v", "high", "-c:a", "aac", "-b:a", "192k", "-t", str(TOTAL), "-movflags", "+faststart", OUT]
p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
NF = int(TOTAL * FPS)
for f in range(NF):
    p.stdin.write(frame_at(f / FPS).tobytes())
    if f % 300 == 0:
        print(f"frame {f}/{NF}", flush=True)
p.stdin.close(); p.wait()
print("done", OUT)
