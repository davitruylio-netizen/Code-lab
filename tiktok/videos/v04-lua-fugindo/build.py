"""v04 (3D): A Lua esta fugindo da gente."""
import sys; sys.path.insert(0, "../../tools")
from montar3d import Video
v = Video(); ls = v.ls
v.cena("wide", 0, '<div class="t-m" id="a1">A Lua está</div><div class="t-xl gold" id="a2">FUGINDO</div><div class="t-m" id="a3">da gente</div>')
v.cena("cm", ls[2]-0.1, '<div class="t-m" id="b1">todo ano, ela se afasta</div><div class="num" id="b2"><span id="b-n">0</span><small> cm</small></div>')
v.cena("unha", ls[3]-0.1, '<div class="card" id="c1">≈ o quanto sua <span class="gold">unha</span><br>cresce em 1 ano</div>')
v.cena("mares", ls[4]-0.1, '<div class="t-m" id="d1">quem empurra?</div><div class="t-xl cool" id="d2">as marés</div>')
v.cena("efeito", ls[5]-0.1, '<div class="t-l" id="e1">efeito colateral…</div><div class="low" style="top:150px"><div class="card" id="e2">hoje: a Lua cobre o Sol todo</div></div>')
v.cena("pequena", ls[6]-0.1, '<div class="t-m" id="f1">daqui a centenas de</div><div class="t-l gold" id="f2">milhões de anos</div><div class="low" style="top:200px"><div class="card" id="f3">a Lua fica pequena demais</div></div>')
v.cena("acabou", ls[7]-0.1, '<div class="t-l" id="g1">FIM do eclipse</div><div class="t-xl hot" id="g2">total</div>')
v.cena("cta", ls[8]-0.1, '<div class="t-l" id="h1">Você já viu</div><div class="t-l gold" id="h2">um eclipse?</div><div class="pill" id="h3">comenta ↓</div>')
v.S["unha"]  # noqa
# render() usa nomes de cena para a regua (cm..unha)
v.S["regua"] = v.S["cm"]
S = v.S
v.js += v.hook("#a1","#a2","#a3") + v.up("#b1", S["cm"]+.05) + v.pop("#b2", S["cm"]+.4) + v.count("#b-n", 3.8, S["cm"]+.5, 2.2, 1)
v.js += v.pop("#c1", S["unha"]+.1) + v.up("#d1", S["mares"]+.05) + v.pop("#d2", v.cap(4,-1)) + v.up("#e1", S["efeito"]+.05) + v.up("#e2", S["efeito"]+.6)
v.js += v.up("#f1", S["pequena"]+.05) + v.up("#f2", S["pequena"]+.3) + v.up("#f3", v.cap(6,-3)) + v.up("#g1", S["acabou"]+.05) + v.pop("#g2", S["acabou"]+.4)
v.js += v.up("#h1", S["cta"]+.05) + v.up("#h2", S["cta"]+.25) + v.pop("#h3", S["cta"]+.9)
v.montar("cena3d.js")
