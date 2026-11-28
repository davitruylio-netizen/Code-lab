"""Legendas comuns a todos os videos: gera HTML + GSAP a partir de assets/timings.json."""
import html
def legendas(L, track=9):
    caps = [c for l in L for c in l["captions"]]; h = []; j = []
    for i, c in enumerate(caps):
        s = max(c["start"] - 0.05, 0.12); e = c["end"] + 0.08
        if i + 1 < len(caps): e = min(e, max(caps[i+1]["start"] - 0.05, 0.12) - 0.01)  # nunca sobrepor a proxima
        h.append(f'<div id="cap{i}" class="clip cap" data-start="{s:.2f}" data-duration="{e-s:.2f}" data-track-index="{track}"><span class="capin">{html.escape(c["text"])}</span></div>')
        j.append(f'tl.fromTo("#cap{i} .capin",{{y:18,opacity:0,scale:.92}},{{y:0,opacity:1,scale:1,duration:.16,ease:"back.out(2)"}},{s:.2f});')
    return "\n".join(h), "\n".join(j)
CSS = """.cap{position:absolute;left:120px;width:660px;top:1100px;height:130px;display:flex;align-items:center;justify-content:center;text-align:center;overflow:visible;z-index:50}
.capin{display:inline-block;font-family:"Poppins";font-size:48px;font-weight:800;color:#fff;padding:6px 20px;border-radius:18px;background:rgba(5,6,15,.55);-webkit-text-stroke:2px #000;paint-order:stroke fill;max-width:660px;white-space:nowrap}"""
