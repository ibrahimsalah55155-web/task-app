"""Turn phrase timings into caption chunks (<= ~34 chars per chunk) and an SRT file.
Long phrases are split at commas/word boundaries; each split point is snapped to the
quietest moment of the real narration near the estimated position."""
import json, os, re, numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(os.path.join(ROOT, 'timing.json')))
a, sr = sf.read(os.path.join(HERE, 'narration.wav'))
hop = int(0.01 * sr)
rms = np.sqrt(np.convolve(a ** 2, np.ones(hop * 3) / (hop * 3), 'same'))[::hop]  # 10 ms frames
MAX = 40

def weight(s):  # rough spoken length: vowel groups + punctuation pauses
    return len(re.findall(r'[aeiouy]+', s.lower())) + 2 * len(re.findall(r'[,:]', s)) + 0.5

def chunks(text):
    if len(text) <= MAX: return [text]
    parts = re.split(r'(?<=[,:])\s+', text)
    out = []
    for p in parts:
        words = p.split()
        n = -(-len(p) // MAX)                      # pieces needed, then balance them
        target = len(p) / n
        cur = ''
        for w in words:
            if cur and len(out) < 10 and len(cur) + 1 + len(w) / 2 > target and n > 1:
                out.append(cur); cur = w; n -= 1
            else:
                cur = (cur + ' ' + w).strip()
        out.append(cur)
    # merge very short pieces into a neighbour if it still fits
    merged = []
    for c in out:
        if merged and len(merged[-1]) + 1 + len(c) <= MAX and (len(c) < 12 or len(merged[-1]) < 12):
            merged[-1] += ' ' + c
        else:
            merged.append(c)
    return merged

def snap(t, lo, hi):
    i0, i1 = int(max(lo, t - 0.3) * 100), int(min(hi, t + 0.3) * 100)
    if i1 <= i0: return t
    return (i0 + int(np.argmin(rms[i0:i1]))) / 100

caps = []
for ph in T:
    cs = chunks(ph['text'])
    total = sum(weight(c) for c in cs)
    t, acc = ph['start'], 0
    for n, c in enumerate(cs):
        acc += weight(c)
        end = ph['end'] if n == len(cs) - 1 else snap(ph['start'] + (ph['end'] - ph['start']) * acc / total, t + 0.4, ph['end'] - 0.4)
        caps.append({'scene': ph['scene'], 'text': c, 'start': round(t, 3), 'end': round(end, 3)})
        t = end

# keep each caption on screen until shortly before the next one (max 0.6 s hold), never past 60 s
for i, c in enumerate(caps):
    nxt = caps[i + 1]['start'] if i + 1 < len(caps) else 60.0
    scene_end = [8, 16, 24, 34, 45, 54, 60][c['scene'] - 1]
    nxt = min(nxt, scene_end)
    c['hold'] = round(min(nxt - 0.05, c['end'] + 0.6), 3)
json.dump(caps, open(os.path.join(ROOT, 'captions.json'), 'w'), indent=1)

def ts(x):
    ms = int(round(x * 1000)); return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"
with open(os.path.join(ROOT, 'build', 'osint-reel-en.srt'), 'w', encoding='utf-8') as f:
    for i, c in enumerate(caps, 1):
        f.write(f"{i}\n{ts(c['start'])} --> {ts(c['hold'])}\n{c['text']}\n\n")
for c in caps: print(c['scene'], c['start'], c['hold'], c['text'])
