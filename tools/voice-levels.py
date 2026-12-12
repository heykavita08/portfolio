"""Measure how loud each case study recording is, 20 times a second, for the play button's fluid motion.
Run after replacing a file in public/audio:  python3 tools/voice-levels.py
Writes src/data/voice-levels.json: one character per 1/20 s, 0 (silent) to z (loudest), plus the length."""
import array, json, math, pathlib, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
RATE, FPS = 16000, 20
chars = '0123456789abcdefghijklmnopqrstuvwxyz'
out = {}
for slug in ('jb-air', 'cooktop', 'peakpause'):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(root / f'public/audio/{slug}.m4a'), '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    pcm = array.array('h', raw)
    n = RATE // FPS
    db = [20 * math.log10(max(1, math.sqrt(sum(x * x for x in pcm[i:i + n]) / len(pcm[i:i + n]))) / 32768) for i in range(0, len(pcm), n)]
    top = sorted(db)[int(len(db) * 0.97)]
    level = [min(1, max(0, (d - (top - 30)) / 30)) ** 1.4 for d in db]   # 30 dB below the loud parts counts as silence
    out[slug] = {'seconds': round(len(pcm) / RATE), 'levels': ''.join(chars[round(v * 35)] for v in level)}
    print(slug, out[slug]['seconds'], len(level), f'average {sum(level) / len(level):.2f}')
(root / 'src/data/voice-levels.json').write_text(json.dumps(out, indent=1) + '\n')
