"""v09 (3D alta qualidade): E se a Terra tivesse aneis?"""
import sys; sys.path.insert(0, "../../tools")
from montar3d import Video
v = Video(); ls = v.ls
v.cena("espaco", 0, '<div class="t-m" id="a1">E se a Terra tivesse</div><div class="t-xl gold" id="a2">ANÉIS?</div>')
v.cena("baixo", ls[2]-0.1, '<div class="t-m" id="b1">mas o mais incrível</div><div class="t-l" id="b2">seria aqui de baixo</div>')
v.cena("arco", ls[3]-0.1, '<div class="t-l" id="c1">um arco gigante</div><div class="t-m" id="c2">de um lado ao outro do céu</div>')
v.cena("dourado", ls[4]-0.1, '<div class="t-m" id="d1">no pôr do sol</div><div class="t-xl gold" id="d2">dourado</div>')
v.cena("noite", ls[5]-0.1, '<div class="t-m" id="e1">de noite, ele</div><div class="t-l" id="e2">iluminaria o céu</div>')
v.cena("passado", ls[6]-0.1, '<div class="t-m" id="f1">a Terra já pode ter tido um anel</div><div class="num" id="f2"><span id="f-n">0</span></div><div class="t-m" id="f3">milhões de anos atrás</div>')
v.cena("cta", ls[7]-0.1, '<div class="t-l" id="g1">Você queria</div><div class="t-l gold" id="g2">ver esse céu?</div><div class="pill" id="g3">comenta ↓</div>')
S = v.S
v.js += ('tl.fromTo("#a1",{y:-14,opacity:.0},{y:0,opacity:1,duration:.5,ease:"power3.out"},0.0001);\n'
         'tl.set("#a1",{opacity:1},0); tl.fromTo("#a2",{scale:1.08,opacity:.0},{scale:1,opacity:1,duration:.6,ease:"expo.out"},0.0001); tl.set("#a2",{opacity:1},0);\n')
v.js += 'tl.to(["#a1","#a2"],{opacity:0,y:-20,duration:.5,ease:"power2.in"},' + f'{ls[1]+.2:.2f});\n'
v.js += v.up("#b1", S["baixo"]+.05) + v.up("#b2", S["baixo"]+.35) + 'tl.to(["#b1","#b2"],{opacity:0,duration:.4},' + f'{S["arco"]-.45:.2f});\n'
v.js += v.up("#c1", S["arco"]+.1) + v.up("#c2", v.cap(3,-3)) + v.up("#d1", S["dourado"]+.05) + v.pop("#d2", v.cap(4,-1))
v.js += v.up("#e1", S["noite"]+.05) + v.up("#e2", v.cap(5,-3))
v.js += v.up("#f1", S["passado"]+.4) + v.pop("#f2", v.cap(6,-5)) + v.count("#f-n", 466, v.cap(6,-5)+.1, 1.8) + v.up("#f3", v.cap(6,-5)+.3)
v.js += v.up("#g1", S["cta"]+.05) + v.up("#g2", S["cta"]+.25) + v.pop("#g3", S["cta"]+.9)
css = """#gl{background:#000}
.scene{text-shadow:0 3px 18px rgba(0,0,0,.9),0 0 2px rgba(0,0,0,.8)}
.t-xl{letter-spacing:4px} #a2{font-size:110px} #f1{font-size:42px} #f2 small{font-size:34px}
.capin{background:rgba(0,0,0,.45)}"""
v.montar("cena3d.js", css)
