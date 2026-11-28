"""v03 (estilo 3D, three.js): Em Venus, um dia dura mais que um ano."""
import json, sys
sys.path.insert(0, "../../tools")
from legendas import legendas, CSS as CAPCSS

T = json.load(open("assets/timings.json")); D = T["duration"]; L = T["lines"]
ls = [l["start"] for l in L]
S = {"hook": 0, "pegadinha": ls[1]-0.1, "giro": ls[2]-0.1, "orbita": ls[3]-0.1, "contrario": ls[4]-0.1,
     "oeste": ls[5]-0.1, "calor": ls[6]-0.1, "cta": ls[7]-0.1}
keys = list(S); ends = {k: (S[keys[i+1]] if i+1 < len(keys) else D) for i, k in enumerate(keys)}
cap_html, cap_js = legendas(L)

def clip(k, inner):
    return f'<div id="sc-{k}" class="clip scene" data-start="{S[k]:.2f}" data-duration="{ends[k]-S[k]:.2f}" data-track-index="2">{inner}</div>'

scenes = "\n".join([
    clip("hook", '<div class="t-m" id="hk1">Em Vênus</div><div class="t-xl" id="hk2">1 dia <span class="gold">&gt;</span> 1 ano</div>'),
    clip("pegadinha", '<div class="t-xl" id="pg1">pegadinha?</div><div class="t-m gold" id="pg2">não.</div>'),
    clip("giro", '<div class="t-m" id="gr1">1 volta em si mesmo</div><div class="num" id="gr2"><span id="gr-n">0</span><small> dias</small></div>'),
    clip("orbita", '<div class="t-m" id="ob1">1 volta no Sol</div><div class="num" id="ob2"><span id="ob-n">0</span><small> dias</small></div><div class="cmp" id="ob3"><div><b>dia</b><i style="width:243px"></i>243</div><div><b>ano</b><i style="width:225px" class="y"></i>225</div></div>'),
    clip("contrario", '<div class="t-l" id="ct1">gira ao</div><div class="t-xl gold" id="ct2">contrário ↻</div>'),
    clip("oeste", '<div class="t-l" id="oe1">o Sol nasce no</div><div class="pill" id="oe2">OESTE</div>'),
    clip("calor", '<div class="num hot" id="cl1"><span id="cl-n">0</span><small> °C</small></div><div class="t-m" id="cl2">derrete chumbo</div>'),
    clip("cta", '<div class="t-l" id="cta1">Qual planeta</div><div class="t-l gold" id="cta2">no próximo?</div><div class="pl"><span>Mercúrio</span><span>Marte</span><span>Júpiter</span><span>Saturno</span></div><div class="pill" id="cta3">comenta ↓</div>'),
])

def up(sel, t, extra=""):
    return f'tl.fromTo("{sel}",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.35,ease:"power3.out"{extra}}},{t:.2f});\n'
def pop(sel, t):
    return f'tl.fromTo("{sel}",{{scale:.4,opacity:0}},{{scale:1,opacity:1,duration:.4,ease:"back.out(2)"}},{t:.2f});\n'
def count(sel, to, t0, dur):
    return f'tl.fromTo({{n:0}},{{n:0}},{{n:{to},duration:{dur:.2f},ease:"power2.out",onUpdate:function(){{document.querySelector("{sel}").textContent=Math.round(this.targets()[0].n)}}}},{t0:.2f});\n'
js = ('tl.fromTo("#hk1",{y:-20,opacity:.9},{y:0,opacity:1,duration:.3,ease:"power3.out"},0.0001);\n'
      'tl.fromTo("#hk2",{scale:1.12,opacity:.95},{scale:1,opacity:1,duration:.4,ease:"back.out(2)"},0.0001);\n'
      + pop("#pg1", S["pegadinha"]+0.05) + pop("#pg2", ls[1]+1.1)
      + up("#gr1", S["giro"]+0.05) + pop("#gr2", ls[2]+3.2) + count("#gr-n", 243, ls[2]+3.3, 1.8)
      + up("#ob1", S["orbita"]+0.05) + pop("#ob2", S["orbita"]+0.4) + count("#ob-n", 225, S["orbita"]+0.5, 2.4)
      + up("#ob3", ls[3]+2.6)
      + up("#ct1", S["contrario"]+0.05) + pop("#ct2", S["contrario"]+0.35)
      + up("#oe1", S["oeste"]+0.05) + pop("#oe2", S["oeste"]+0.5)
      + pop("#cl1", S["calor"]+0.1) + count("#cl-n", 450, S["calor"]+0.2, 2.2) + up("#cl2", L[6]["captions"][-2]["start"])
      + up("#cta1", S["cta"]+0.05) + up("#cta2", S["cta"]+0.25) + up(".pl", S["cta"]+0.6) + pop("#cta3", S["cta"]+1.2))

page = open("../../tools/template_v03_3d.html").read()
for a, b in {"__DUR__": f"{D:.2f}", "__SCENES__": scenes, "__CAPS__": cap_html, "__CAPJS__": cap_js,
             "__SCENEJS__": js, "__S__": json.dumps(S), "__CAPCSS__": CAPCSS}.items():
    page = page.replace(a, b)
import shutil; shutil.copy("../../tools/lib/three-0.158.0.min.js", "assets/")
open("index.html", "w").write(page); print("ok", D, {k: round(v, 2) for k, v in S.items()})
