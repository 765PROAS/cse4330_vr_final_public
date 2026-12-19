"""The one-minute backup video of WA5 (implementation plan §11): Quest screen recordings + figures + captions.

The course plays it at the 12/10 session if the live demo fails, so it must explain itself without sound
or a speaker: every shot has a caption line, every recording a tag (task, delay).

    python video/make_video.py                          storyboard video/storyboard.json -> video/out/backup_1min.mp4
    python video/make_video.py --figures analysis/figures/pilot     figures of the pilot instead of the main study
    python video/make_video.py --demo                   stand-in recordings and figures (no headset needed)
    python video/make_video.py --sheet-only             only the contact sheet of an existing video

Run it where ffmpeg is: the WSL conda Python has it (imageio-ffmpeg). From Windows PowerShell:
    wsl -e bash -lc "cd ~/cse4330_vr_final && ~/miniconda3/bin/python video/make_video.py"
or give --ffmpeg <path> / set FFMPEG.

The storyboard (JSON) is a list of segments, played in order:
    {"type": "title", "dur": 4, "title": "...", "subtitle": "...", "footer": "..."}
    {"type": "clip",  "dur": 10, "src": "raw/A_0ms.mp4", "start": 3.0, "tag": "Task A · 0 ms", "caption": "...",
                      "audio": true}
    {"type": "pair",  "dur": 12, "left": {"src": ..., "start": ..., "tag": ...}, "right": {...},
                      "caption": "...", "audio": "left" | "right" | "none"}
    {"type": "image", "dur": 8, "src": "{fig}/fig1_success.png", "caption": "..."}
Paths are relative to the storyboard's folder; "{fig}" is the figures folder (--figures, default
analysis/figures/main, else analysis/figures/pilot). Every segment is encoded alike (H.264, 30 fps, AAC 48 kHz
stereo; silent where there is no sound) and the segments are joined without re-encoding. A contact sheet
(<out>_sheet.png: the middle frame of every segment) is written next to the video for a quick look.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
W, H, FPS = 1920, 1080, 30
FADE = 0.25                      # s, fade in / out of every segment
BG, INK, INK2 = (16, 18, 24), (240, 241, 245), (170, 175, 190)
FONT_DIRS = ["C:/Windows/Fonts", "/mnt/c/Windows/Fonts", "/usr/share/fonts/truetype/dejavu"]
FONTS = {False: ["malgun.ttf", "DejaVuSans.ttf"], True: ["malgunbd.ttf", "DejaVuSans-Bold.ttf"]}   # Korean + Latin


def font(size, bold=False):
    for name in FONTS[bold]:
        for d in FONT_DIRS:
            p = os.path.join(d, name)
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default(size)


def find_ffmpeg(arg=None):
    if arg or os.environ.get("FFMPEG"):
        return arg or os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        return shutil.which("ffmpeg")


def run(ff, args):
    p = subprocess.run([ff, "-hide_banner", "-loglevel", "error", "-y"] + args, capture_output=True, text=True)
    if p.returncode:
        raise SystemExit(f"ffmpeg failed:\n  {' '.join(args)}\n{p.stderr.strip()}")


def probe(ff, path):
    """(duration s, width, height, has audio) from ffmpeg's own header print (no ffprobe needed)."""
    p = subprocess.run([ff, "-hide_banner", "-i", path], capture_output=True, text=True)
    err = p.stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else None
    v = re.search(r"Video: .*?(\d{2,5})x(\d{2,5})", err)
    return dur, (int(v.group(1)) if v else None), (int(v.group(2)) if v else None), "Audio:" in err


# ---------------------------------------------------------------- drawing (Pillow)

def wrap(draw, text, f, width):
    """Lines of text that fit width (breaks at spaces; a long word stays whole)."""
    out = []
    for para in text.split("\n"):
        line = ""
        for word in para.split(" "):
            t = (line + " " + word).strip()
            if draw.textlength(t, font=f) <= width or not line:
                line = t
            else:
                out.append(line)
                line = word
        out.append(line)
    return out


def caption_bar(img, text, size=40):
    """Dark band at the bottom with one or two lines of white text."""
    if not text:
        return
    d = ImageDraw.Draw(img)
    f = font(size)
    lines = wrap(d, text, f, W - 160)
    while len(lines) > 2 and size > 28:
        size -= 2
        f = font(size)
        lines = wrap(d, text, f, W - 160)
    lh = int(size * 1.35)
    h = lh * len(lines) + 36
    d.rectangle([0, H - h, W, H], fill=(0, 0, 0, 175))
    for i, line in enumerate(lines):
        d.text((W // 2, H - h + 18 + i * lh + lh // 2), line, font=f, fill=INK + (255,), anchor="mm")


def tag(img, text, x, y, size=34):
    """Rounded label box (task and delay of a recording)."""
    if not text:
        return
    d = ImageDraw.Draw(img)
    f = font(size, bold=True)
    w = d.textlength(text, font=f)
    d.rounded_rectangle([x, y, x + w + 36, y + size + 24], radius=12, fill=(0, 0, 0, 185))
    d.text((x + 18, y + 12 + size // 2), text, font=f, fill=INK + (255,), anchor="lm")


def overlay_png(path, caption=None, tags=()):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for text, x, y in tags:
        tag(img, text, x, y)
    caption_bar(img, caption)
    img.save(path)


def title_png(path, seg):
    img = Image.new("RGBA", (W, H), BG + (255,))
    d = ImageDraw.Draw(img)
    y = H // 2 - 120
    for line in wrap(d, seg.get("title", ""), font(64, True), W - 300):
        d.text((W // 2, y), line, font=font(64, True), fill=INK, anchor="mm")
        y += 86
    y += 20
    for line in wrap(d, seg.get("subtitle", ""), font(38), W - 300):
        d.text((W // 2, y), line, font=font(38), fill=INK2, anchor="mm")
        y += 54
    if seg.get("footer"):
        d.text((W // 2, H - 90), seg["footer"], font=font(30), fill=INK2, anchor="mm")
    img.convert("RGB").save(path)


def image_png(path, src, caption):
    """A figure on white, fitted above the caption band."""
    img = Image.new("RGBA", (W, H), (255, 255, 255, 255))
    fig = Image.open(src).convert("RGB")
    room_h = H - 170
    s = min((W - 120) / fig.width, room_h / fig.height)
    fig = fig.resize((int(fig.width * s), int(fig.height * s)), Image.LANCZOS)
    img.paste(fig, ((W - fig.width) // 2, (room_h - fig.height) // 2 + 20))
    caption_bar(img, caption)
    img.convert("RGB").save(path)


# ---------------------------------------------------------------- segments (ffmpeg)

ENC = ["-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", str(FPS),
       "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart"]
SILENCE = ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]


def fades(dur):
    return f"fade=t=in:st=0:d={FADE},fade=t=out:st={max(dur - FADE, 0):.3f}:d={FADE}"


def fit(i, w, h, out):
    return (f"[{i}:v]scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=black,"
            f"setsar=1,fps={FPS}[{out}]")


def source(ff, base, part, dur):
    """Checked input of a recording: (path, start, has audio)."""
    src = os.path.join(base, part["src"])
    if not os.path.exists(src):
        raise SystemExit(f"recording not found: {src}")
    length, _, _, audio = probe(ff, src)
    start = float(part.get("start", 0))
    if length is not None and start + dur > length + 0.05:
        raise SystemExit(f"{src}: {start:.1f} + {dur:.1f} s is past its end ({length:.1f} s); lower start or dur")
    return src, start, audio


def seg_clip(ff, base, seg, out, tmp):
    dur = float(seg["dur"])
    src, start, audio = source(ff, base, seg, dur)
    ov = os.path.join(tmp, os.path.basename(out) + ".png")
    overlay_png(ov, seg.get("caption"), [(seg.get("tag"), 40, 36)])
    args = ["-ss", f"{start}", "-t", f"{dur}", "-i", src, "-loop", "1", "-t", f"{dur}", "-i", ov] + SILENCE
    use_audio = audio and seg.get("audio", True)
    fc = (fit(0, W, H, "b") + f";[b][1:v]overlay=0:0,{fades(dur)},format=yuv420p[v]"
          + (";[0:a]aresample=48000,apad[a]" if use_audio else ""))
    run(ff, args + ["-filter_complex", fc, "-map", "[v]", "-map", "[a]" if use_audio else "2:a", "-t", f"{dur}"] + ENC + [out])


def seg_pair(ff, base, seg, out, tmp):
    dur = float(seg["dur"])
    L, R = seg["left"], seg["right"]
    ls, lst, la = source(ff, base, L, dur)
    rs, rst, ra = source(ff, base, R, dur)
    ov = os.path.join(tmp, os.path.basename(out) + ".png")
    overlay_png(ov, seg.get("caption"), [(L.get("tag"), 40, 36), (R.get("tag"), W // 2 + 40, 36)])
    side = seg.get("audio", "none")
    args = (["-ss", f"{lst}", "-t", f"{dur}", "-i", ls, "-ss", f"{rst}", "-t", f"{dur}", "-i", rs,
             "-loop", "1", "-t", f"{dur}", "-i", ov] + SILENCE)
    fc = (fit(0, W // 2 - 4, H, "l") + ";" + fit(1, W // 2 - 4, H, "r")
          + ";[l]pad=iw+8:ih:0:0:color=black[l2];[l2][r]hstack=inputs=2[b]"
          + f";[b][2:v]overlay=0:0,{fades(dur)},format=yuv420p[v]")
    amap = "3:a"
    if side == "left" and la:
        fc += ";[0:a]aresample=48000,apad[a]"
        amap = "[a]"
    elif side == "right" and ra:
        fc += ";[1:a]aresample=48000,apad[a]"
        amap = "[a]"
    run(ff, args + ["-filter_complex", fc, "-map", "[v]", "-map", amap, "-t", f"{dur}"] + ENC + [out])


def seg_still(ff, png, dur, out):
    args = ["-loop", "1", "-t", f"{dur}", "-i", png] + SILENCE
    fc = f"[0:v]scale={W}:{H},setsar=1,fps={FPS},{fades(dur)},format=yuv420p[v]"
    run(ff, args + ["-filter_complex", fc, "-map", "[v]", "-map", "1:a", "-t", f"{dur}"] + ENC + [out])


def resolve(seg, figdir):
    """Replace {fig} in every src of a segment."""
    def r(p):
        return p.replace("{fig}", figdir) if isinstance(p, str) else p
    seg = dict(seg)
    for k in ("src",):
        if k in seg:
            seg[k] = r(seg[k])
    for side in ("left", "right"):
        if side in seg:
            seg[side] = dict(seg[side], src=r(seg[side]["src"]))
    return seg


def build(ff, board, base, figdir, out, tmp):
    parts = []
    for i, seg in enumerate(board["segments"]):
        seg = resolve(seg, figdir)
        p = os.path.join(tmp, f"seg{i:02d}.mp4")
        kind = seg["type"]
        if kind == "title":
            png = os.path.join(tmp, f"seg{i:02d}.png")
            title_png(png, seg)
            seg_still(ff, png, float(seg["dur"]), p)
        elif kind == "image":
            src = os.path.join(base, seg["src"])
            if not os.path.exists(src):
                raise SystemExit(f"figure not found: {src} (python analysis/figures.py data, or --figures)")
            png = os.path.join(tmp, f"seg{i:02d}.png")
            image_png(png, src, seg.get("caption"))
            seg_still(ff, png, float(seg["dur"]), p)
        elif kind == "clip":
            seg_clip(ff, base, seg, p, tmp)
        elif kind == "pair":
            seg_pair(ff, base, seg, p, tmp)
        else:
            raise SystemExit(f"segment {i}: unknown type {kind!r}")
        parts.append(p)
        print(f"  segment {i + 1}/{len(board['segments'])}: {kind:5s} {float(seg['dur']):4.1f} s")
    lst = os.path.join(tmp, "list.txt")
    with open(lst, "w", encoding="utf-8") as f:
        f.writelines(f"file '{p}'\n" for p in parts)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    run(ff, ["-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", out])
    return parts


def contact_sheet(ff, video, board, out_png, tmp):
    """The middle frame of every segment in a grid, with its number and duration."""
    t, frames = 0.0, []
    for i, seg in enumerate(board["segments"]):
        d = float(seg["dur"])
        p = os.path.join(tmp, f"sheet{i:02d}.png")
        run(ff, ["-ss", f"{t + d / 2:.2f}", "-i", video, "-frames:v", "1", "-vf", "scale=480:-2", p])
        frames.append((p, f"{i + 1}  {seg['type']}  {t:.0f}–{t + d:.0f} s"))
        t += d
    cols = 3
    rows = (len(frames) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 500 + 20, rows * 310 + 20), (255, 255, 255))
    d = ImageDraw.Draw(sheet)
    for k, (p, label) in enumerate(frames):
        x, y = 20 + (k % cols) * 500, 20 + (k // cols) * 310
        sheet.paste(Image.open(p).convert("RGB"), (x, y + 30))
        d.text((x, y + 4), label, font=font(20, True), fill=(25, 25, 25))
    sheet.save(out_png)


# ---------------------------------------------------------------- stand-ins for --demo

def make_demo(ff, board, base, figdir, tmp):
    """Stand-in recordings (test pattern, a beep in the task B ones; 1024 x 1024 like a Quest capture)
    and stand-in figures, for every path the storyboard names that does not exist."""
    made = []
    for seg in board["segments"]:
        seg = resolve(seg, figdir)
        parts = [seg] if seg["type"] == "clip" else [seg.get("left"), seg.get("right")] if seg["type"] == "pair" else []
        for p in parts:
            src = os.path.join(base, p["src"])
            if os.path.exists(src):
                continue
            os.makedirs(os.path.dirname(src), exist_ok=True)
            n = float(p.get("start", 0)) + float(seg["dur"]) + 2
            beep = "B_" in os.path.basename(src)
            run(ff, ["-f", "lavfi", "-i", f"testsrc2=size=1024x1024:rate=72:duration={n}"]
                + (["-f", "lavfi", "-i", f"sine=frequency=660:duration={n}:beep_factor=4"] if beep else [])
                + ["-c:v", "libx264", "-pix_fmt", "yuv420p"] + (["-c:a", "aac"] if beep else []) + ["-t", f"{n}", src])
            made.append(src)
        if seg["type"] == "image":
            src = os.path.join(base, seg["src"])
            if not os.path.exists(src):
                os.makedirs(os.path.dirname(src), exist_ok=True)
                img = Image.new("RGB", (1040, 760), (255, 255, 255))
                d = ImageDraw.Draw(img)
                d.rectangle([60, 60, 980, 700], outline=(180, 180, 180), width=3)
                d.text((520, 380), f"stand-in for {os.path.basename(src)}", font=font(36), fill=(120, 120, 120), anchor="mm")
                img.save(src)
                made.append(src)
    return made


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--board", default=os.path.join(HERE, "storyboard.json"))
    ap.add_argument("--figures", help="figures folder for {fig} (default analysis/figures/main, else .../pilot)")
    ap.add_argument("-o", "--out", default=os.path.join(HERE, "out", "backup_1min.mp4"))
    ap.add_argument("--ffmpeg")
    ap.add_argument("--demo", action="store_true", help="stand-ins for missing recordings and figures (video/out/demo/)")
    ap.add_argument("--sheet-only", action="store_true")
    a = ap.parse_args(argv)
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    ff = find_ffmpeg(a.ffmpeg)
    if not ff:
        sys.exit("ffmpeg not found: run with the WSL conda Python (imageio-ffmpeg), or give --ffmpeg")
    with open(a.board, encoding="utf-8") as f:
        board = json.load(f)
    base = os.path.dirname(os.path.abspath(a.board))
    if a.demo:
        demo_root = os.path.join(HERE, "out", "demo")
        base = demo_root                     # recordings and figures of the demo live apart from the real ones
        figdir = "figures"
        out = a.out if a.out != ap.get_default("out") else os.path.join(HERE, "out", "demo_backup_1min.mp4")
    else:
        figdir = a.figures or next((d for d in ("analysis/figures/main", "analysis/figures/pilot")
                                    if os.path.isdir(os.path.join(REPO, d))), "analysis/figures/main")
        figdir = os.path.relpath(os.path.join(REPO, figdir), base) if not os.path.isabs(figdir) else figdir
        out = a.out
    total = sum(float(s["dur"]) for s in board["segments"])
    limit = float(board.get("max_seconds", 60))
    print(f"storyboard {a.board}: {len(board['segments'])} segments, {total:.1f} s (limit {limit:.0f} s)")
    if total > limit + 0.5:
        sys.exit(f"the storyboard runs {total:.1f} s: shorten some 'dur' to stay within {limit:.0f} s")
    tmp = tempfile.mkdtemp(prefix="video_")
    try:
        if a.demo:
            for p in make_demo(ff, board, base, figdir, tmp):
                print(f"  stand-in {os.path.relpath(p, HERE)}")
        if not a.sheet_only:
            build(ff, board, base, figdir, out, tmp)
        dur, w, h, audio = probe(ff, out)
        sheet = os.path.splitext(out)[0] + "_sheet.png"
        contact_sheet(ff, out, board, sheet, tmp)
        print(f"{out}: {dur:.1f} s, {w}x{h}, sound {'yes' if audio else 'no'}, {os.path.getsize(out) / 1e6:.1f} MB")
        print(f"contact sheet: {sheet}")
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
