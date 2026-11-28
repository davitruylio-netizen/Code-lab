import json, html
T = json.load(open("assets/timings.json")); D = T["duration"]; L = T["lines"]
caps = [c for l in L for c in l["captions"]]
cap_html = []; cap_js = []
for i, c in enumerate(caps):
    s = max(c["start"] - 0.05, 0.12); e = c["end"] + 0.08
    if i + 1 < len(caps): e = min(e, caps[i+1]["start"] - 0.02)
    cid = f"cap{i}"
    cap_html.append(f'<div id="{cid}" class="clip cap" data-start="{s:.2f}" data-duration="{e-s:.2f}" data-track-index="9"><span class="capin">{html.escape(c["text"])}</span></div>')
    cap_js.append(f'tl.fromTo("#{cid} .capin",{{y:18,opacity:0,scale:.92}},{{y:0,opacity:1,scale:1,duration:.16,ease:"back.out(2)"}},{s:.2f});')
ls = [l["start"] for l in L]
# cenas: inicio de cada uma
S = {"hook":0, "serio":ls[1]-0.1, "ferro":ls[2]-0.1, "nova":ls[3]-0.1, "terra":ls[5]-0.1, "poeira":ls[7]-0.1, "cta":ls[8]-0.1}
keys = list(S); ends = {k:(S[keys[i+1]] if i+1<len(keys) else D) for i,k in enumerate(keys)}
def clip(k, inner, extra=""):
    return f'<div id="sc-{k}" class="clip scene" data-start="{S[k]:.2f}" data-duration="{ends[k]-S[k]:.2f}" data-track-index="2" {extra}>{inner}</div>'
scenes = "\n".join([
 clip("hook", '<div class="big" id="hook-t1">Tem um pedaço de</div><div class="huge glow" id="hook-t2">ESTRELA MORTA</div><div class="big" id="hook-t3">dentro de você.</div>'),
 clip("serio", '<div class="huge" id="serio-t">Sério.</div>'),
 clip("ferro", '<div id="fe-card"><div id="fe-num">26</div><div id="fe-sym">Fe</div><div id="fe-name">Ferro</div></div><div class="mid" id="fe-t">o ferro do seu sangue</div>'),
 clip("nova", '<div class="mid" id="nova-t">SUPERNOVA</div>'),
 clip("terra", '<div class="mid" id="terra-t">bilhões de anos depois…</div>'),
 clip("poeira", '<div class="big" id="po-t1">você é</div><div class="huge glow" id="po-t2">poeira de estrela</div>'),
 clip("cta", '<div class="big" id="cta-t1">Qual estrela morreu</div><div class="big" id="cta-t2">pra você existir?</div><div class="pill" id="cta-t3">comenta ↓</div>'),
])
js_scenes = f"""
tl.fromTo("#hook-t2",{{scale:1.18,opacity:.0}},{{scale:1,opacity:1,duration:.35,ease:"expo.out"}},0.0001);
tl.fromTo("#hook-t1",{{y:-30,opacity:.85}},{{y:0,opacity:1,duration:.4,ease:"power3.out"}},0.0001);
tl.fromTo("#hook-t3",{{y:30,opacity:.85}},{{y:0,opacity:1,duration:.4,ease:"power3.out"}},0.0001);
tl.set("#hook-t2",{{opacity:1}},0);
tl.fromTo("#hook-t2",{{textShadow:"0 0 30px #ff7a3c"}},{{textShadow:"0 0 70px #ff7a3c",duration:1.2,ease:"sine.inOut",yoyo:true,repeat:2}},0.4);
tl.fromTo("#serio-t",{{scale:2.2,opacity:0}},{{scale:1,opacity:1,duration:.22,ease:"expo.out"}},{S['serio']:.2f});
tl.fromTo("#fe-card",{{scale:.4,rotation:-12,opacity:0}},{{scale:1,rotation:0,opacity:1,duration:.5,ease:"back.out(1.7)"}},{S['ferro']+0.05:.2f});
tl.fromTo("#fe-card",{{y:0}},{{y:-14,duration:1.6,ease:"sine.inOut",yoyo:true,repeat:1}},{S['ferro']+0.6:.2f});
tl.fromTo("#fe-t",{{y:40,opacity:0}},{{y:0,opacity:1,duration:.4,ease:"power3.out"}},{S['ferro']+0.35:.2f});
tl.fromTo("#nova-t",{{scale:.6,opacity:0,}},{{scale:1,opacity:1,duration:.6,ease:"expo.out"}},{S['nova']+2.45:.2f});
tl.fromTo("#terra-t",{{opacity:0,y:20}},{{opacity:1,y:0,duration:.5,ease:"power2.out"}},{S['terra']+0.1:.2f});
tl.to("#terra-t",{{opacity:0,duration:.4}},{S['terra']+2.6:.2f});
tl.fromTo("#po-t1",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.35,ease:"power3.out"}},{S['poeira']+0.05:.2f});
tl.fromTo("#po-t2",{{scale:1.3,opacity:0,filter:"blur(12px)"}},{{scale:1,opacity:1,filter:"blur(0px)",duration:.7,ease:"expo.out"}},{S['poeira']+0.9:.2f});
tl.fromTo("#cta-t1",{{x:-60,opacity:0}},{{x:0,opacity:1,duration:.35,ease:"power3.out"}},{S['cta']+0.05:.2f});
tl.fromTo("#cta-t2",{{x:60,opacity:0}},{{x:0,opacity:1,duration:.35,ease:"power3.out"}},{S['cta']+0.25:.2f});
tl.fromTo("#cta-t3",{{scale:0,opacity:0}},{{scale:1,opacity:1,duration:.4,ease:"back.out(2.5)"}},{S['cta']+0.9:.2f});
tl.fromTo("#cta-t3",{{y:0}},{{y:12,duration:.45,ease:"sine.inOut",yoyo:true,repeat:3}},{S['cta']+1.3:.2f});
"""
page = open("../../tools/template_v01.html").read()
for a,b in {"__DUR__":f"{D:.2f}","__SCENES__":scenes,"__CAPS__":"\n".join(cap_html),"__CAPJS__":"\n".join(cap_js),
            "__SCENEJS__":js_scenes,"__S__":json.dumps(S)}.items():
    page = page.replace(a,b)
open("index.html","w").write(page); print("ok", D, S)
