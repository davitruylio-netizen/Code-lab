"""v11: trailer do jogo Ilha de Cinzas (gameplay gravado + textos + narracao)."""
import json, sys
sys.path.insert(0, "../../tools")
from legendas import legendas, CSS as CAPCSS
T = json.load(open("assets/timings.json")); D = T["duration"]; L = T["lines"]
S = {"A":0,"B":2.75,"C":6.0,"D":8.17,"E":10.4,"F":12.85,"G":15.7,"H":19.0,"I":22.2}
keys=list(S); ends={k:(S[keys[i+1]] if i+1<len(keys) else D) for i,k in enumerate(keys)}
def clip(k, inner, cls="scene"):
    return f'<div id="sc-{k}" class="clip {cls}" data-start="{S[k]:.2f}" data-duration="{ends[k]-S[k]:.2f}" data-track-index="2">{inner}</div>'
scenes = "\n".join([
  clip("A",'<div class="kick" id="a1">VOO ATL-417</div><div class="big" id="a2">SEU AVIÃO<br><span class="lava">CAIU</span></div>'),
  clip("B",'<div class="mid" id="b1">o rádio quebrou</div><div class="chip" id="b2">4 peças espalhadas</div>'),
  clip("C",'<div class="chip" id="c1">PEÇA 1 · cauda do avião</div>'),
  clip("D",'<div class="chip hot" id="d1">PEÇA 2 · rio de lava</div>'),
  clip("E",'<div class="chip hot" id="e1">PEÇA 4 · borda da cratera</div>'),
  clip("F",'<div class="big red" id="f1">MAYDAY</div><div class="mid" id="f2">socorro enviado</div>'),
  clip("G",'<div class="big" id="g1">SOBRE<span class="lava">VIVA</span></div>'),
  clip("H",'<div class="big" id="h1">RESGATE</div><div class="mid" id="h2">corra até a fumaça vermelha</div>'),
  clip("I",'<div class="title" id="i1">ILHA DE<br><span class="lava">CINZAS</span></div><div class="mid" id="i2">um jogo 3D feito do zero em 2 horas</div><div class="pill" id="i3">comenta: eu quero ↓</div>'),
])
def up(sel,t): return f'tl.fromTo("{sel}",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.35,ease:"power3.out"}},{t:.2f});\n'
def pop(sel,t): return f'tl.fromTo("{sel}",{{scale:1.35,opacity:0}},{{scale:1,opacity:1,duration:.3,ease:"expo.out"}},{t:.2f});\n'
js = ('tl.fromTo("#a1",{y:-14,opacity:.9},{y:0,opacity:1,duration:.4,ease:"power3.out"},0.0001);\n'
      'tl.fromTo("#a2",{scale:1.12,opacity:.95},{scale:1,opacity:1,duration:.5,ease:"expo.out"},0.0001);\n'
      + up("#b1",S["B"]+.1) + pop("#b2",S["B"]+.9) + pop("#c1",S["C"]+.15) + pop("#d1",S["D"]+.15) + pop("#e1",S["E"]+.15)
      + pop("#f1",S["F"]+.55) + up("#f2",S["F"]+1.0)
      + pop("#g1",S["G"]+.2) + pop("#h1",S["H"]+.15) + up("#h2",S["H"]+.6)
      + pop("#i1",S["I"]+.3) + up("#i2",S["I"]+1.0) + pop("#i3",S["I"]+2.4)
      + 'tl.to("#i3",{scale:1.06,duration:.45,ease:"sine.inOut",yoyo:true,repeat:4},' + f'{S["I"]+2.9:.2f});\n'
      + 'tl.fromTo("#shade",{opacity:0},{opacity:.55,duration:.8,ease:"power2.out"},' + f'{S["I"]+.1:.2f});\n')
cap_html, cap_js = legendas(L)
page = f'''<!doctype html>
<html lang="pt-BR"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1080, height=1920" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
:root{{--ink:#f3ece4;--lava:#ff6a1f;--lava2:#ffb347;--red:#ff3b2f}}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:1080px;height:1920px;overflow:hidden;background:#000}}
#root{{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:"Inter";color:var(--ink)}}
#gp{{position:absolute;inset:0;width:1080px;height:1920px;object-fit:cover}}
#shade{{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 35%,rgba(0,0,0,.2),rgba(0,0,0,.85));opacity:0;z-index:5}}
.scene{{position:absolute;left:120px;width:768px;top:300px;height:780px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:30px;gap:14px;text-align:center;z-index:10;text-shadow:0 4px 26px rgba(0,0,0,.95),0 0 3px rgba(0,0,0,.9)}}
.kick{{font:600 34px "Oswald";letter-spacing:10px;color:var(--lava2)}}
.big{{font:700 128px/0.95 "Oswald";letter-spacing:2px}}
.title{{font:700 150px/0.92 "Oswald";letter-spacing:3px;margin-top:70px}}
.mid{{font:600 46px "Inter"}}
.lava{{color:var(--lava)}} .red{{color:var(--red)}}
.chip{{font:700 42px "Oswald";letter-spacing:2px;padding:12px 30px;border-radius:14px;background:rgba(10,8,6,.72);border:2px solid var(--lava2);text-shadow:none}}
.chip.hot{{border-color:var(--lava);color:#ffd2b0}}
.pill{{margin-top:30px;font:700 48px "Oswald";letter-spacing:2px;padding:16px 46px;border-radius:999px;background:linear-gradient(180deg,var(--lava2),var(--lava));color:#1a0b03;text-shadow:none}}
{CAPCSS}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{D:.2f}" data-width="1080" data-height="1920">
<video id="gp" class="clip" src="assets/gameplay.mp4" data-start="0" data-duration="{D:.2f}" data-track-index="1" muted playsinline></video>
<div id="shade" class="clip" data-start="0" data-duration="{D:.2f}" data-track-index="3"></div>
{scenes}
{cap_html}
<audio id="voz" class="clip" src="assets/narracao.wav" data-start="0" data-duration="{D:.2f}" data-track-index="10" data-volume="1"></audio>
<audio id="trilha" class="clip" src="assets/trilha.wav" data-start="0" data-duration="{D:.2f}" data-track-index="11" data-volume="0.22" data-fade-out="1.5"></audio>
</div>
<script>
const tl = gsap.timeline({{paused:true}});
{js}
{cap_js}
window.__timelines["main"] = tl;
</script></body></html>'''
open("index.html","w").write(page); print("ok", D)
