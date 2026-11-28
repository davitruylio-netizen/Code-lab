"""v06 (3D): Em Marte, o por do sol e azul."""
import sys; sys.path.insert(0, "../../tools")
from montar3d import Video
v = Video(); ls = v.ls
v.cena("hook", 0, '<div class="t-m" id="a1">Em Marte, o pôr do sol é</div><div class="t-xl cool" id="a2">AZUL</div>')
v.cena("contrario", ls[1]-0.1, '<div class="t-l" id="a3">o contrário</div><div class="t-l" id="a4">da Terra</div>')
v.cena("terra", ls[2]-0.1, '<div class="tag2" id="b0">TERRA</div><div class="t-m" id="b1">dia: céu <span class="chip b">azul</span></div><div class="t-m" id="b2">pôr do sol: <span class="chip o">laranja</span></div>')
v.cena("caramelo", ls[3]-0.1, '<div class="tag2 r" id="c0">MARTE</div><div class="t-m" id="c1">dia: céu <span class="chip g">caramelo</span></div>')
v.cena("azul", ls[4]-0.1, '<div class="tag2 r" id="d0">MARTE</div><div class="t-m" id="d1">pôr do sol: <span class="chip b">azul</span></div>')
v.cena("poeira", ls[5]-0.1, '<div class="t-m" id="e1">culpa da</div><div class="t-l gold" id="e2">poeira fininha</div><div class="t-m" id="e3">que espalha a luz</div>')
v.cena("robos", ls[6]-0.1, '<div class="t-m" id="f1">os robôs que estão lá</div><div class="t-l gold" id="f2">já fotografaram</div>')
v.cena("cta", ls[7]-0.1, '<div class="t-l" id="g1">Você trocaria</div><div class="t-l gold" id="g2">o nosso por esse?</div><div class="pill" id="g3">comenta ↓</div>')
S = v.S
v.js += v.hook("#a1","#a2") + v.up("#a3", S["contrario"]+.05) + v.up("#a4", S["contrario"]+.25)
v.js += v.pop("#b0", S["terra"]+.05) + v.up("#b1", S["terra"]+.3) + v.up("#b2", v.cap(2,-2))
v.js += v.pop("#c0", S["caramelo"]+.05) + v.up("#c1", S["caramelo"]+.3) + v.pop("#d0", S["azul"]+.05) + v.up("#d1", v.cap(4,-2))
v.js += v.up("#e1", S["poeira"]+.05) + v.pop("#e2", S["poeira"]+.4) + v.up("#e3", v.cap(5,-3))
v.js += v.up("#f1", S["robos"]+.05) + v.up("#f2", S["robos"]+.4) + v.up("#g1", S["cta"]+.05) + v.up("#g2", S["cta"]+.25) + v.pop("#g3", S["cta"]+.9)
css = """.tag2{font-size:36px;font-weight:900;letter-spacing:6px;padding:8px 26px;border-radius:999px;background:#2f6fe0;color:#fff;text-shadow:none;margin-bottom:10px}
.tag2.r{background:#c4532a}
.chip{padding:0 12px;border-radius:12px;color:#fff;text-shadow:none}.chip.b{background:#2f6fe0}.chip.o{background:#e8641f}.chip.g{background:#a8742f}"""
v.montar("cena3d.js", css)
