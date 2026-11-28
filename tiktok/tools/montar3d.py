"""Montador generico para videos 3D (tools/template_3d.html + tools/base3d.js).
Uso no build.py de cada video:
    from montar3d import Video
    v = Video()                      # le assets/timings.json
    v.cena("hook", 0, '<div ...>')   # cenas HTML em ordem; fim = inicio da proxima
    v.js += v.up("#id", t) ...       # animacoes de texto
    v.montar("cena3d.js", css="...")
"""
import json, shutil, os
from legendas import legendas, CSS as CAPCSS
TOOLS = os.path.dirname(os.path.abspath(__file__))

class Video:
    def __init__(self):
        T = json.load(open("assets/timings.json")); self.D = T["duration"]; self.L = T["lines"]
        self.ls = [l["start"] for l in self.L]; self.S = {}; self._c = []; self.js = ""
    def cap(self, line, i):  # inicio da legenda i da frase line (aceita negativos)
        return self.L[line]["captions"][i]["start"]
    def cena(self, k, start, html):
        self.S[k] = round(start, 3); self._c.append((k, html))
    def up(self, sel, t):
        return f'tl.fromTo("{sel}",{{y:30,opacity:0}},{{y:0,opacity:1,duration:.35,ease:"power3.out"}},{t:.2f});\n'
    def pop(self, sel, t):
        return f'tl.fromTo("{sel}",{{scale:.4,opacity:0}},{{scale:1,opacity:1,duration:.4,ease:"back.out(2)"}},{t:.2f});\n'
    def hook(self, *sels):  # textos ja visiveis no quadro 0
        return "".join(f'tl.fromTo("{s}",{{scale:1.1,opacity:.95}},{{scale:1,opacity:1,duration:.4,ease:"back.out(2)"}},0.0001);\n' for s in sels)
    def count(self, sel, to, t0, dur, dec=0):
        return (f'tl.fromTo({{n:0}},{{n:0}},{{n:{to},duration:{dur:.2f},ease:"power2.out",onUpdate:function(){{'
                f'document.querySelector("{sel}").textContent=this.targets()[0].n.toFixed({dec}).replace(".",",")}}}},{t0:.2f});\n')
    def montar(self, cena3d, css=""):
        keys = [k for k, _ in self._c]
        html = []
        for i, (k, inner) in enumerate(self._c):
            end = self.S[keys[i+1]] if i + 1 < len(keys) else self.D
            html.append(f'<div id="sc-{k}" class="clip scene" data-start="{self.S[k]:.2f}" data-duration="{end-self.S[k]:.2f}" data-track-index="2">{inner}</div>')
        cap_html, cap_js = legendas(self.L)
        page = open(f"{TOOLS}/template_3d.html").read()
        for a, b in {"__DUR__": f"{self.D:.2f}", "__SCENES__": "\n".join(html), "__CAPS__": cap_html, "__CAPJS__": cap_js,
                     "__SCENEJS__": self.js, "__S__": json.dumps(self.S), "__CAPCSS__": CAPCSS, "__EXTRACSS__": css,
                     "__SCENE3D__": open(cena3d).read()}.items():
            page = page.replace(a, b)
        shutil.copy(f"{TOOLS}/lib/three-0.158.0.min.js", "assets/"); shutil.copy(f"{TOOLS}/base3d.js", "assets/")
        open("index.html", "w").write(page); print("ok", self.D, self.S)
