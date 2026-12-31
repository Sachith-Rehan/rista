"""After the render studio has run: make the soft close-up images and encode the turntable videos."""
import glob, os, subprocess
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter
for n in ['orange', 'orange-slice', 'leaf', 'ice', 'swirl-candy', 'lime-slice', 'sprinkle-purple', 'sprinkle-blue', 'ginger', 'bubble']:
    im = Image.open(f'public/img/{n}.webp').convert('RGBa').resize((360, 360)).filter(ImageFilter.GaussianBlur(7)).convert('RGBA')
    im.save(f'public/img/{n}-soft.webp', quality=70, alpha_quality=80)
os.makedirs('assets/videos', exist_ok=True)
def enc(d):
    n = os.path.basename(d); c = len(glob.glob(d + '/*.jpg'))
    if c not in (72, 120): return f'{n}: waiting ({c})'
    r = subprocess.run(['ffmpeg', '-y', '-v', 'error', '-framerate', '24', '-i', f'{d}/%03d.jpg', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-threads', '3', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'assets/videos/{n}.mp4'], capture_output=True, text=True)
    return f'{n}: {r.stderr.strip() or "ok"}'
with ThreadPoolExecutor(2) as e: print('\n'.join(e.map(enc, sorted(glob.glob('.render/*')))))
