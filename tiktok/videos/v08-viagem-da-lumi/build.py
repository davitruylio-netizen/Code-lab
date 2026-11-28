"""v08 (historinha 3D): A longa viagem da Lumi."""
import sys; sys.path.insert(0, "../../tools")
from montar3d import Video
v = Video(); ls = v.ls
v.cena("intro", 0, '<div class="t-m" id="a1">A longa viagem da</div><div class="t-xl gold" id="a2">Lumi</div>')
v.cena("centro", ls[1]-0.1, '<div class="t-m" id="b1">nasceu no</div><div class="t-l gold" id="b2">centro do Sol</div>')
v.cena("esbarra", ls[2]-0.1, '<div class="t-l" id="c1">esbarra pra cá…</div><div class="t-l gold" id="c2">esbarra pra lá…</div>')
v.cena("milhares", ls[4]-0.1, '<div class="num" id="d1"><span id="d-n">0</span><small> anos</small></div><div class="t-m" id="d2">só pra sair do Sol!</div>')
v.cena("rapido", ls[5]-0.1, '<div class="t-m" id="e1">depois, até a Terra:</div><div class="num" id="e2"><span id="e-n">0</span><small> min</small></div>')
v.cena("ceu", ls[6]-0.1, '<div class="t-l" id="f1">atravessou o céu…</div>')
v.cena("olho", ls[7]-0.1, '<div class="t-m" id="g1">e entrou no olho</div><div class="t-l gold" id="g2">de alguém</div>')
v.cena("lembra", ls[8]-0.1, '<div class="t-m" id="h1">essa luz viajou</div><div class="t-l" id="h2">milhares de anos</div><div class="t-l" id="h3">até você</div>')
v.cena("cta", ls[9]-0.1, '<div class="t-l" id="i1">Quer mais</div><div class="t-l gold" id="i2">histórias assim?</div><div class="pill" id="i3">comenta ↓</div>')
S = v.S
v.js += v.hook("#a1","#a2") + v.up("#b1", S["centro"]+.05) + v.pop("#b2", v.cap(1,3))
v.js += v.pop("#c1", ls[3]) + v.pop("#c2", v.cap(3,-1))
v.js += v.pop("#d1", S["milhares"]+.1) + v.count("#d-n", 10000, S["milhares"]+.2, 2.2) + v.up("#d2", v.cap(4,-2))
v.js += 'tl.set("#d-n",{textContent:"+10.000"},' + f'{S["milhares"]+2.45:.2f});\n'
v.js += v.up("#e1", S["rapido"]+.05) + v.pop("#e2", v.cap(5,-3)) + v.count("#e-n", 8, v.cap(5,-3)+.1, 1.4)
v.js += v.up("#f1", S["ceu"]+.05) + v.up("#g1", S["olho"]+.05) + v.pop("#g2", v.cap(7,1))
v.js += v.up("#h1", v.cap(8,3)) + v.pop("#h2", v.cap(8,-3)) + v.up("#h3", v.cap(8,-1))
v.js += v.up("#i1", S["cta"]+.05) + v.up("#i2", S["cta"]+.25) + v.pop("#i3", S["cta"]+.9)
v.montar("cena3d.js", "#i1,#h1,#h2,#h3{color:#2a1205;text-shadow:0 2px 14px rgba(255,240,200,.8)} #h2,#i2{color:#7a2d00;text-shadow:0 2px 14px rgba(255,240,200,.8)}")
