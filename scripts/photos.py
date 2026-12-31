"""Make the realistic photos with Gemini. Usage: python scripts/photos.py [name ...]   (needs GEMINI_API_KEY)
Existing files are skipped, so nothing is paid for twice. Delete a file to remake it."""
import base64, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
OUT = 'assets/photos'; MODEL = 'gemini-3.1-flash-image'
STUDIO = 'Ultra-realistic high-end commercial food photograph, 100mm macro lens, crisp focus across the whole object, bright softbox light from upper left, natural imperfect texture, real-world object, not CGI. '
def on(colour): return f' Exactly one subject, isolated, floating, complete and not cropped, centred with generous empty margin on every side. The entire background is one perfectly flat solid {colour} with no gradient, no shadow, no reflection, no floor. No text, no logo.'
MAG, GRN, BLK = on('pure magenta #FF00FF'), on('pure chroma green #00FF00'), on('pure black #000000')
JOBS = {
 'orange': (STUDIO+'A whole ripe orange with fine dimpled peel, a short stem and one fresh green leaf, tiny cold water droplets on the skin.'+MAG, '1:1'),
 'orange-slice': (STUDIO+'A fresh juicy orange cut in half, cut face angled toward the camera, glistening translucent pulp, a few juice drops.'+MAG, '1:1'),
 'orange-splash': (STUDIO+'A dynamic splash of real orange juice frozen mid-air, a curling ribbon of liquid with flying droplets, high-speed photography.'+on('pure blue #0000FF'), '1:1'),
 'lime-slice': (STUDIO+'A fresh juicy green lime cut in half, cut face angled toward the camera, glistening pulp, tiny droplets.'+MAG, '1:1'),
 'leaf': (STUDIO+'A small sprig of two fresh green mint leaves, visible veins, one water droplet.'+MAG, '1:1'),
 'ginger': (STUDIO+'A fresh knobbly ginger root with papery tan skin, one end freshly sliced to show the pale yellow fibrous flesh.'+GRN, '1:1'),
 'ice': (STUDIO+'One large crystal-clear melting ice cube with internal cracks, trapped bubbles and wet edges, bright white rim light.'+BLK, '1:1'),
 'water-splash': (STUDIO+'A dynamic splash of clear water frozen mid-air, a crown of liquid with many flying droplets, bright white rim light, high-speed photography.'+BLK, '1:1'),
 'cola-splash': (STUDIO+'A dynamic splash of dark brown cola frozen mid-air, a curling ribbon of fizzy amber-edged liquid with foam bubbles and flying droplets, backlit, high-speed photography.'+GRN, '1:1'),
 'swirl-candy': (STUDIO+'A single round glossy hard candy lollipop with a yellow, cream and purple spiral, on no stick, slight sugar imperfections, angled three-quarter view.'+GRN, '1:1'),
 'jelly-beans': (STUDIO+'A loose cluster of about seven glossy jelly beans in blue, yellow, purple and orange tumbling through the air, clearly separated.'+GRN, '1:1'),
 'shop': ('Documentary photograph, 35mm lens, late-afternoon golden light: a small Sri Lankan village roadside grocery shop with a tiled roof, king coconuts and bananas hanging in front, a glass-door drinks fridge glowing inside filled with plain unlabelled colourful soft drink bottles, palm trees behind, quiet road in front, no people. Rich natural colour, realistic. No readable text, no signs, no brand names.', '16:9'),
 'underwater': ('Real underwater photograph looking up toward the bright surface of very clear blue water, sun rays and fine air bubbles rising, deep royal blue at the bottom fading to light at the top, calm and clean, no fish, no people, no text.', '16:9'),
}
def run(name):
    path = f'{OUT}/{name}.png'
    if os.path.exists(path): return f'{name}: already there'
    prompt, ratio = JOBS[name]
    body = {'contents': [{'parts': [{'text': prompt}]}], 'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': ratio, 'imageSize': '2K' if ratio == '16:9' else '1K'}}}
    req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent', json.dumps(body).encode(), {'Content-Type': 'application/json', 'x-goog-api-key': os.environ['GEMINI_API_KEY']})
    try: d = json.load(urllib.request.urlopen(req, timeout=170))
    except urllib.error.HTTPError as e: return f'{name}: FAILED {e.code} {e.read()[:300]}'
    except Exception as e: return f'{name}: FAILED {e}'
    for p in d.get('candidates', [{}])[0].get('content', {}).get('parts', []):
        if 'inlineData' in p:
            from io import BytesIO; from PIL import Image
            im = Image.open(BytesIO(base64.b64decode(p['inlineData']['data']))).convert('RGB'); im.save(path); return f'{name}: {im.size}'
    return f'{name}: no image {json.dumps(d)[:300]}'
if __name__ == '__main__':
    with ThreadPoolExecutor(5) as ex:
        for r in ex.map(run, sys.argv[1:] or JOBS): print(r, flush=True)
