"""v02 (estilo 2D chapado): Algumas estrelas que voce ve ja morreram."""
import json, sys
sys.path.insert(0, "../../tools")
from legendas import legendas, CSS as CAPCSS

T = json.load(open("assets/timings.json")); D = T["duration"]; L = T["lines"]
ls = [l["start"] for l in L]
S = {"hook": 0, "porque": ls[1]-0.1, "luz": ls[2]-0.1, "seculos": ls[4]-0.1, "passado": ls[5]-0.1,
     "fim": ls[6]-0.1, "hoje": ls[7]-0.1, "cta": ls[8]-0.1}
S["boom"] = L[6]["captions"][-1]["start"]          # "vai explodir."
keys = ["hook", "porque", "luz", "seculos", "passado", "fim", "hoje", "cta"]
ends = {k: (S[keys[i+1]] if i+1 < len(keys) else D) for i, k in enumerate(keys)}
cap_html, cap_js = legendas(L)

def clip(k, inner):
    return f'<div id="sc-{k}" class="clip scene" data-start="{S[k]:.2f}" data-duration="{ends[k]-S[k]:.2f}" data-track-index="2">{inner}</div>'

scenes = "\n".join([
    clip("hook", '<div class="t-l" id="hk1">Essa estrela</div><div class="t-xl coral" id="hk2">pode nem</div><div class="t-xl coral" id="hk3">existir mais.</div>'),
    clip("porque", '<div class="t-xl" id="pq">Sabe por quê?</div>'),
    clip("luz", '<div class="tag" id="lz1">a luz viaja…</div><div class="counter" id="lz2"><span id="lz-n">0</span><small> anos</small></div>'),
    clip("seculos", '<div class="t-l" id="sc1">você vê ela como</div><div class="t-xl mustard" id="sc2">séculos atrás</div>'),
    clip("passado", '<div class="t-l" id="ps1">olhar pro céu</div><div class="eq" id="ps2">=</div><div class="t-xl mustard" id="ps3">olhar pro passado</div>'),
    clip("fim", '<div class="tag coralbg" id="fm1">Betelgeuse: fim da vida</div>'),
    clip("hoje", '<div class="t-l" id="hj1">se explodir hoje…</div><div class="t-l mustard" id="hj2">a gente só vê</div><div class="t-l mustard" id="hj3">daqui a séculos</div>'),
    clip("cta", '<div class="t-l" id="ct1">Ela já explodiu?</div><div class="btns"><div class="btn" id="ct2">SIM</div><div class="btn alt" id="ct3">NÃO</div></div><div class="pill" id="ct4">comenta ↓</div>'),
])

js = f"""
tl.fromTo("#hk1",{{y:-24,opacity:.9}},{{y:0,opacity:1,duration:.35,ease:"power3.out"}},0.0001);
tl.fromTo(["#hk2","#hk3"],{{scale:1.12,opacity:.95}},{{scale:1,opacity:1,duration:.4,ease:"back.out(2)",stagger:.08}},0.0001);
tl.fromTo("#pq",{{rotation:-6,scale:.5,opacity:0}},{{rotation:0,scale:1,opacity:1,duration:.35,ease:"back.out(2.5)"}},{S['porque']:.2f});
tl.fromTo("#lz1",{{x:-40,opacity:0}},{{x:0,opacity:1,duration:.35,ease:"power3.out"}},{S['luz']+0.1:.2f});
tl.fromTo("#lz2",{{scale:.4,opacity:0}},{{scale:1,opacity:1,duration:.4,ease:"back.out(2)"}},{ls[3]+0.2:.2f});
tl.fromTo("#lz-n",{{innerText:0}},{{innerText:500,duration:{ls[4]-ls[3]-0.9:.2f},ease:"power2.out",snap:{{innerText:10}},modifiers:{{innerText:v=>"+"+Math.round(v)}}}},{ls[3]+0.4:.2f});
tl.fromTo("#sc1",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.35,ease:"power3.out"}},{S['seculos']+0.05:.2f});
tl.fromTo("#sc2",{{scale:1.3,opacity:0}},{{scale:1,opacity:1,duration:.45,ease:"back.out(2)"}},{S['seculos']+0.9:.2f});
tl.fromTo("#ps1",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.3,ease:"power3.out"}},{S['passado']+0.05:.2f});
tl.fromTo("#ps2",{{scale:0,opacity:0}},{{scale:1,opacity:1,duration:.3,ease:"back.out(3)"}},{S['passado']+0.5:.2f});
tl.fromTo("#ps3",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.35,ease:"power3.out"}},{S['passado']+0.8:.2f});
tl.fromTo("#fm1",{{y:-30,opacity:0}},{{y:0,opacity:1,duration:.35,ease:"power3.out"}},{S['fim']+0.1:.2f});
tl.to("#fm1",{{opacity:0,duration:.2}},{S['boom']-0.25:.2f});
tl.fromTo("#hj1",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.3,ease:"power3.out"}},{S['hoje']+0.05:.2f});
tl.fromTo(["#hj2","#hj3"],{{y:30,opacity:0}},{{y:0,opacity:1,duration:.3,ease:"power3.out",stagger:.15}},{ls[7]+1.6:.2f});
tl.fromTo("#ct1",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.3,ease:"power3.out"}},{S['cta']+0.05:.2f});
tl.fromTo(["#ct2","#ct3"],{{scale:0,opacity:0}},{{scale:1,opacity:1,duration:.35,ease:"back.out(2.5)",stagger:.12}},{S['cta']+0.5:.2f});
tl.fromTo("#ct4",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.3,ease:"power3.out"}},{S['cta']+1.1:.2f});
tl.to("#ct4",{{y:12,duration:.4,ease:"sine.inOut",yoyo:true,repeat:3}},{S['cta']+1.5:.2f});
"""
page = open("../../tools/template_v02_2d.html").read()
for a, b in {"__DUR__": f"{D:.2f}", "__SCENES__": scenes, "__CAPS__": cap_html, "__CAPJS__": cap_js,
             "__SCENEJS__": js, "__S__": json.dumps(S), "__CAPCSS__": CAPCSS}.items():
    page = page.replace(a, b)
open("index.html", "w").write(page); print("ok", D, {k: round(v, 2) for k, v in S.items()})
