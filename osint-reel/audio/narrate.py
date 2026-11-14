"""Synthesize the English narration phrase by phrase with Kokoro, fit each scene
into its window, and write narration.wav plus timing.json (used for captions/SRT)."""
import json, sys, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MODELS = sys.argv[1]
S = json.load(open(os.path.join(ROOT, 'script.json')))
k = Kokoro(os.path.join(MODELS, 'kokoro-v1.0.onnx'), os.path.join(MODELS, 'voices-v1.0.bin'))
# Deep, confident male: mostly Onyx, with Michael for clarity.
VOICE = k.get_voice_style('am_onyx') * 0.6 + k.get_voice_style('am_michael') * 0.4
SR = 24000
LEAD, TAIL = 0.12, 0.12        # quiet margin after a scene starts / before it ends
GAP = {',': 0.18, ':': 0.30, '.': 0.38, '?': 0.40}  # pause after a phrase, by its last mark

def say(text, speed):
    text = text.replace('OSINT', 'Oh-sint')
    a, sr = k.create(text, voice=VOICE, speed=speed, lang='en-us')
    assert sr == SR
    # trim leading/trailing silence
    env = np.abs(a) > 0.01
    i, j = np.argmax(env), len(a) - np.argmax(env[::-1])
    i, j = max(0, i - int(0.02 * SR)), min(len(a), j + int(0.05 * SR))
    return a[i:j]

def gap(p):
    return GAP.get(p.strip()[-1], 0.2)

out = np.zeros(int(S['duration'] * SR), dtype=np.float32)
timing = []
for sc in S['scenes']:
    window = sc['end'] - sc['start'] - LEAD - TAIL
    speed = 1.0                       # natural pace; only nudged up where the window demands it
    while True:
        clips = [say(p, speed) for p in sc['phrases']]
        talk = sum(len(c) for c in clips) / SR
        for squeeze in (1.0, 0.8, 0.65):  # tighten pauses before speeding up
            gaps = [gap(p) * squeeze for p in sc['phrases'][:-1]]
            need = talk + sum(gaps)
            if need <= window:
                break
        if need <= window or speed >= 1.3:
            break
        speed = round(speed + 0.02, 2)
    # spread any spare time: a little more breathing room between phrases, rest at the end
    spare = window - need
    extra = min(spare * 0.5, 0.25 * len(gaps)) / max(1, len(gaps)) if gaps else 0
    t = sc['start'] + LEAD + (min(spare * 0.25, 0.3) if spare > 0 else 0)
    print(f"scene {sc['id']}: speed {speed}, speech+pauses {need:.2f}s of {window:.2f}s", file=sys.stderr)
    for n, (p, c) in enumerate(zip(sc['phrases'], clips)):
        s0 = int(round(t * SR))
        out[s0:s0 + len(c)] += c
        dur = len(c) / SR
        timing.append({'scene': sc['id'], 'text': p, 'start': round(t, 3), 'end': round(t + dur, 3), 'speed': speed})
        t += dur + (gaps[n] + extra if n < len(gaps) else 0)
    assert t <= sc['end'] + 1e-6, (sc['id'], t)

peak = np.max(np.abs(out))
out = out / peak * 0.89
sf.write(os.path.join(HERE, 'narration.wav'), out, SR, subtype='PCM_16')
json.dump(timing, open(os.path.join(ROOT, 'timing.json'), 'w'), indent=1)
