import sys, json, wave
import numpy as np
from faster_whisper import WhisperModel

src = sys.argv[1]
out = sys.argv[2]
model_name = sys.argv[3] if len(sys.argv) > 3 else "small"
device = sys.argv[4] if len(sys.argv) > 4 else "cpu"

w = wave.open(src, 'rb')
sr = w.getframerate()
d = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
if w.getnchannels() > 1:
    d = d.reshape(-1, w.getnchannels()).mean(axis=1)
# resample to 16000 Hz
target = 16000
n_out = int(round(len(d) * target / sr))
x_old = np.linspace(0, 1, len(d), endpoint=False)
x_new = np.linspace(0, 1, n_out, endpoint=False)
audio = np.interp(x_new, x_old, d).astype(np.float32)
print('audio samples', len(audio), 'dur', len(audio) / target)

try:
    model = WhisperModel(model_name, device=device, compute_type=("float16" if device == "cuda" else "int8"), cpu_threads=8)
except Exception as e:
    print('device', device, 'failed:', repr(e)[:200], '-> cpu')
    model = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=8)

segments, info = model.transcribe(audio, language="fa", word_timestamps=True, vad_filter=False,
                                 beam_size=5, condition_on_previous_text=False)
print('detected lang', info.language, round(info.language_probability, 3))
words = []
segs = []
for seg in segments:
    segs.append({'start': seg.start, 'end': seg.end, 'text': seg.text})
    print(f'[SEG {seg.start:6.2f} -> {seg.end:6.2f}] {seg.text}')
    for wd in seg.words or []:
        words.append({'start': round(wd.start, 3), 'end': round(wd.end, 3), 'word': wd.word, 'prob': round(wd.probability, 3)})
        print(f'   {wd.start:6.2f} -> {wd.end:6.2f}  p={wd.probability:.2f}  {wd.word}')

json.dump({'model': model_name, 'device': device, 'segments': segs, 'words': words},
          open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('saved', out, 'words', len(words))
