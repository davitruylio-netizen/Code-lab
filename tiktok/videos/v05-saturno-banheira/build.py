"""v05 (3D): Saturno boiaria numa banheira."""
import sys; sys.path.insert(0, "../../tools")
from montar3d import Video
v = Video(); ls = v.ls
v.cena("bath0", 0, '<div class="t-l" id="a1">Saturno</div><div class="t-xl gold" id="a2">BOIARIA</div><div class="t-m" id="a3">numa banheira</div>')
v.cena("teoria", ls[1]-0.1, '<div class="t-l" id="a4">(na teoria)</div>')
v.cena("terras", ls[2]-0.1, '<div class="t-m" id="b1">cabem mais de</div><div class="num" id="b2"><span id="b-n">0</span><small> Terras</small></div>')
v.cena("gases", ls[3]-0.1, '<div class="t-m" id="c1">feito quase só de</div><div class="t-l cool" id="c2">hidrogênio</div><div class="t-l cool" id="c3">+ hélio</div>')
v.cena("dens", ls[4]-0.1, '<div class="t-m" id="d1">densidade média</div><div class="card dens" id="d2"><div><b>Terra</b><i style="width:330px" class="e"></i>5,5</div><div><b>água</b><i style="width:60px" class="w"></i>1,0</div><div><b>Saturno</b><i style="width:42px"></i>0,7</div></div>')
v.cena("boiar", ls[5]-0.1, '<div class="t-m" id="e1">numa banheira grande o bastante…</div><div class="t-xl gold" id="e2">boia!</div>')
v.cena("achar", ls[6]-0.1, '<div class="t-l" id="f1">só falta achar</div><div class="t-l gold" id="f2">a banheira</div>')
v.cena("cta", ls[7]-0.1, '<div class="t-l" id="g1">Qual planeta</div><div class="t-l gold" id="g2">afunda mais rápido?</div><div class="pill" id="g3">comenta ↓</div>')
S = v.S; S["bath"] = S["boiar"]
v.js += v.hook("#a1","#a2","#a3") + v.pop("#a4", S["teoria"]+.05)
v.js += v.up("#b1", S["terras"]+.05) + v.pop("#b2", S["terras"]+.4) + v.count("#b-n", 760, S["terras"]+.5, 3.0)
v.js += v.up("#c1", S["gases"]+.05) + v.pop("#c2", S["gases"]+.6) + v.pop("#c3", v.cap(3,-1))
v.js += v.up("#d1", S["dens"]+.05) + v.up("#d2", S["dens"]+.35)
v.js += v.up("#e1", S["boiar"]+.05) + v.pop("#e2", S["boiar"]+1.0) + v.up("#f1", S["achar"]+.05) + v.up("#f2", S["achar"]+.3)
v.js += v.up("#g1", S["cta"]+.05) + v.up("#g2", S["cta"]+.25) + v.pop("#g3", S["cta"]+.9)
css = """.dens{display:flex;flex-direction:column;gap:12px;margin-top:20px}
.dens div{display:flex;align-items:center;gap:14px}.dens b{width:170px;text-align:left}
.dens i{display:block;height:28px;border-radius:8px;background:var(--gold)}.dens i.e{background:#4b8bff}.dens i.w{background:#7fd7ff}
#e1{font-size:44px}"""
v.montar("cena3d.js", css)
