"""Gera narracao Kokoro frase a frase + trilha ambiente + timings de legenda.
uso: python3 narrar.py roteiro.json pasta_assets
roteiro.json: {"voice":"pm_alex","speed":1.05,"lines":[{"text":"falado","legenda":"opcional, com algarismos","pause":0.35}, ...]}
"""
import json, sys, re, numpy as np, soundfile as sf
def falado(txt):  # peso de tempo: numeros contam como falados por extenso
    return re.sub(r"\d", "x"*8, txt.replace("°C", " graus"))
from kokoro_onnx import Kokoro
import os
K = os.environ.get("KOKORO_DIR", os.path.expanduser("~/.cache/kokoro")) + "/"
cfg = json.load(open(sys.argv[1])); out = sys.argv[2]
k = Kokoro(K + "kokoro-v1.0.onnx", K + "voices-v1.0.bin")
SR = 24000; t = 0.25; chunks = [np.zeros(int(SR*t))]; lines = []
for ln in cfg["lines"]:
    s, sr = k.create(ln["text"], voice=cfg.get("voice", "pm_alex"), speed=cfg.get("speed", 1.05), lang="pt-br")
    # corta silencio das pontas
    idx = np.where(np.abs(s) > 0.01)[0]; s = s[max(idx[0]-240,0): idx[-1]+480]
    d = len(s)/SR
    words = ln.get("legenda", ln["text"]).split()
    # grupos de legenda: ate 4 palavras, tempo proporcional a caracteres
    groups, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 3 or re.search(r"[.,!?…]$", w): groups.append(cur); cur = []
    if cur: groups.append(cur)
    tot = sum(len(falado(" ".join(g))) for g in groups); gt = t  # legenda pode usar algarismos
    caps = []
    for g in groups:
        gd = d * len(falado(" ".join(g))) / tot
        caps.append({"text": " ".join(g), "start": round(gt, 3), "end": round(gt+gd, 3)}); gt += gd
    lines.append({"text": ln["text"], "start": round(t, 3), "end": round(t+d, 3), "captions": caps})
    chunks.append(s); p = ln.get("pause", 0.3); chunks.append(np.zeros(int(SR*p))); t += d + p
voice = np.concatenate(chunks).astype(np.float32)
voice = voice / (np.abs(voice).max() + 1e-9) * 0.89
total = len(voice)/SR + 0.8
sf.write(f"{out}/narracao.wav", np.concatenate([voice, np.zeros(int(SR*0.8))]), SR)
# trilha ambiente: pad suave (acorde menor com 9a), deterministico
n = int(SR*total); tt = np.arange(n)/SR
pad = np.zeros(n)
for f, a in [(110, .5), (164.81, .35), (220, .3), (261.63, .22), (329.63, .15), (493.88, .08)]:
    pad += a*np.sin(2*np.pi*f*tt + 0.3*np.sin(2*np.pi*0.07*tt*f/110))
pad *= 0.6 + 0.4*np.sin(2*np.pi*0.05*tt)**2
env = np.minimum(1, tt/2.0) * np.minimum(1, (total-tt)/2.0)
pad = pad*env; pad = pad/np.abs(pad).max()*0.5
sf.write(f"{out}/trilha.wav", pad.astype(np.float32), SR)
json.dump({"duration": round(total, 2), "lines": lines}, open(f"{out}/timings.json", "w"), ensure_ascii=False, indent=1)
print("duracao", round(total, 2))
for l in lines: print(l["start"], l["end"], l["text"])
