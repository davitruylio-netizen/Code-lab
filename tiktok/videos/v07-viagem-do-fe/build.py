"""v07 (historinha 3D): A viagem do Fe."""
import sys; sys.path.insert(0, "../../tools")
from montar3d import Video
v = Video(); ls = v.ls
v.cena("intro", 0, '<div class="t-m" id="a1">A viagem do</div><div class="t-xl gold" id="a2">Fê</div>')
v.cena("nasceu", ls[1]-0.1, '<div class="t-m" id="b1">nasceu no coração de</div><div class="t-l gold" id="b2">uma estrela gigante</div>')
v.cena("ultimos", ls[2]-0.1, '<div class="t-m" id="c1">a estrela não aguentou…</div>')
v.cena("nova", ls[3]-0.1, '<div class="t-xl cool" id="d1">SUPERNOVA!</div>')
v.cena("viagem", ls[4]-0.1, '<div class="t-m" id="e1">sozinho pelo espaço</div><div class="t-l gold" id="e2">milhões de anos</div>')
v.cena("nuvem", ls[5]-0.1, '<div class="t-m" id="f1">uma nuvem girando virou</div><div class="t-l gold" id="f2">o Sol e os planetas</div>')
v.cena("terra", ls[6]-0.1, '<div class="t-m" id="g1">um planetinha</div><div class="t-l cool" id="g2">azul</div>')
v.cena("rochas", ls[7]-0.1, '<div class="t-l" id="h1"><span id="h-r">rochas</span> · <span id="h-a">rios</span> · <span id="h-p">plantas</span></div>')
v.cena("sangue", ls[8]-0.1, '<div class="t-m" id="i1">hoje ele tá</div><div class="t-l hot" id="i2">no seu sangue</div>')
v.cena("familia", ls[9]-0.1, '<div class="t-m" id="j1">dá um oi pras estrelas</div><div class="t-l gold" id="j2">são da família</div>')
v.cena("cta", ls[10]-0.1, '<div class="t-l" id="k1">Qual história</div><div class="t-l gold" id="k2">você quer depois?</div><div class="pill" id="k3">comenta ↓</div>')
S = v.S
v.js += v.hook("#a1","#a2") + v.up("#b1", S["nasceu"]+.05) + v.pop("#b2", v.cap(1,2)) + v.up("#c1", v.cap(2,-3))
v.js += v.pop("#d1", S["nova"]+.15) + v.up("#e1", S["viagem"]+.05) + v.pop("#e2", v.cap(4,-2))
v.js += v.up("#f1", S["nuvem"]+.05) + v.pop("#f2", v.cap(5,-3)) + v.up("#g1", S["terra"]+.05) + v.pop("#g2", v.cap(6,-1))
v.js += v.pop("#h-r", v.cap(7,0)+.1) + v.pop("#h-a", v.cap(7,1)) + v.pop("#h-p", v.cap(7,-1))
v.js += v.up("#i1", S["sangue"]+.05) + v.pop("#i2", v.cap(8,1)) + v.up("#j1", S["familia"]+.05) + v.pop("#j2", v.cap(9,-2))
v.js += v.up("#k1", S["cta"]+.05) + v.up("#k2", S["cta"]+.25) + v.pop("#k3", S["cta"]+.9)
v.montar("cena3d.js", "#h1{font-size:54px}")
