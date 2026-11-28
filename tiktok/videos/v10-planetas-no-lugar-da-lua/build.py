"""v10 (3D cinema): E se trocassemos a Lua por outros planetas?"""
import sys; sys.path.insert(0, "../../tools")
from montar3d import Video
v = Video(); ls = v.ls
def tag(i, nome, mult, cls="gold"):
    return f'<div class="t-xl {cls}" id="n{i}">{nome}</div><div class="t-m" id="m{i}">{mult}</div>'
v.cena("intro", 0, '<div class="t-m" id="a1">E se a gente trocasse</div><div class="t-xl gold" id="a2">a Lua</div><div class="t-m" id="a3">por outros planetas?</div>')
v.cena("lua", ls[1]-0.1, tag(1,"Lua","tamanho real no céu ↓","") )
v.cena("marte", ls[2]-0.1, tag(2,"Marte","2× a Lua","hot"))
v.cena("netuno", ls[3]-0.1, tag(3,"Netuno","14× a Lua","cool"))
v.cena("jupiter", ls[4]-0.1, tag(4,"Júpiter","40× a Lua"))
v.cena("saturno", ls[5]-0.1, tag(5,"Saturno","anéis de quase 40° no céu"))
v.cena("mares", ls[6]-0.1, '<div class="t-m" id="b1">lindo… mas as marés</div><div class="t-l cool" id="b2">seriam gigantescas</div>')
v.cena("cta", ls[7]-0.1, '<div class="t-l" id="c1">Qual você queria</div><div class="t-l gold" id="c2">no céu?</div><div class="pill" id="c3">comenta ↓</div>')
S = v.S
v.js += v.hook("#a1","#a2","#a3")
for i,k in enumerate(["lua","marte","netuno","jupiter","saturno"],1):
    v.js += v.pop(f"#n{i}", S[k]+.1) + v.up(f"#m{i}", S[k]+.45)
v.js += v.up("#b1", S["mares"]+.05) + v.pop("#b2", v.cap(6,-2)) + v.up("#c1", S["cta"]+.05) + v.up("#c2", S["cta"]+.25) + v.pop("#c3", S["cta"]+.9)
css = """#gl{background:#000} .scene{text-shadow:0 3px 18px rgba(0,0,0,.9),0 0 2px rgba(0,0,0,.8)}
.t-xl{font-size:104px} .capin{background:rgba(0,0,0,.45)}"""
v.montar("cena3d.js", css)
