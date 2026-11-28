// Biblioteca 3D compartilhada (three.js r158 global THREE). Tudo deterministico.
window.B3 = (function () {
  const W = 1080, H = 1920;
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
  const cl = x => Math.max(0, Math.min(1, x)), ss = x => { x = cl(x); return x * x * (3 - 2 * x) }, lerp = (a, b, k) => a + (b - a) * k;
  // ruido de valor + fbm com semente
  function noise(seed) {
    const r = rng(seed), N = 64, g = Array.from({ length: N * N }, () => r());
    const at = (x, y) => g[((x % N) + N) % N + (((y % N) + N) % N) * N];
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, f = t => t * t * (3 - 2 * t); return lerp(lerp(at(xi, yi), at(xi + 1, yi), f(xf)), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), f(xf)), f(yf)) };
    return (x, y) => vn(x, y) * .5 + vn(x * 2, y * 2) * .25 + vn(x * 4, y * 4) * .125 + vn(x * 8, y * 8) * .0625;
  }
  // textura de planeta: faixas deformadas por ruido; craters>0 desenha crateras
  function planetTex(seed, cols, bands, swirl, opts = {}) {
    const w = 512, h = 256, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d"), im = g.createImageData(w, h), fbm = noise(seed);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w * 16, v = y / h * 8, q = fbm(u, v);
      let k = opts.blobs ? cl((fbm(u * .7 + 3, v * .7) - .38) * 3.2) : (Math.sin(v * bands + q * swirl) * .5 + .5);
      if (opts.ice && (y < h * .07 || y > h * .93)) k = 1.01;
      const n = cols.length - 1, i = Math.min(n - 1, Math.floor(Math.min(k, 1) * n)), f = Math.min(k, 1) * n - i, A = cols[i], B = cols[i + 1], o = (y * w + x) * 4;
      const sh = 0.85 + 0.3 * fbm(u * 2 + 7, v * 2);
      const c = k > 1 ? [245, 248, 255] : [lerp(A[0], B[0], f) * sh, lerp(A[1], B[1], f) * sh, lerp(A[2], B[2], f) * sh];
      im.data[o] = Math.min(255, c[0]); im.data[o + 1] = Math.min(255, c[1]); im.data[o + 2] = Math.min(255, c[2]); im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    if (opts.craters) { const r = rng(seed + 9); for (let i = 0; i < opts.craters; i++) { const x = r() * w, y = h * .1 + r() * h * .8, rad = 2 + r() * r() * 18; g.fillStyle = "rgba(0,0,0,.22)"; g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill(); g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 1.5; g.beginPath(); g.arc(x - 1, y - 1, rad, 3.6, 5.8); g.stroke() } }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
  }
  function glowTex(rgb) {
    const cv = document.createElement("canvas"); cv.width = cv.height = 256; const g = cv.getContext("2d"), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.35, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(cv);
  }
  function glow(rgb, size, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity })); s.scale.set(size, size, 1); return s; }
  function sphere(rad, tex, seg = 96, mat = {}) { return new THREE.Mesh(new THREE.SphereGeometry(rad, seg, seg / 2), new THREE.MeshStandardMaterial(Object.assign({ map: tex, roughness: .9, metalness: 0 }, mat))); }
  function stars(scene, seed = 11, n = 1800, R = 80) {
    const r = rng(seed), p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1); p[i * 3] = R * Math.sin(b) * Math.cos(a); p[i * 3 + 1] = R * Math.sin(b) * Math.sin(a); p[i * 3 + 2] = R * Math.cos(b) }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, opacity: .8 })); scene.add(pts); return pts;
  }
  function setup(canvasId, bg = 0x03040a) {
    const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById(canvasId), antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(); scene.background = new THREE.Color(bg);
    const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 400);
    const BASE = new THREE.Vector3(0, 0, 7);
    // ponto da tela (px) -> mundo no plano z, com a camera padrao em BASE olhando a origem
    function toWorld(px, py, z = 0) {
      cam.position.copy(BASE); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      const v = new THREE.Vector3(px / W * 2 - 1, -(py / H) * 2 + 1, .5).unproject(cam).sub(cam.position).normalize(); const d = (z - cam.position.z) / v.z; return cam.position.clone().add(v.multiplyScalar(d));
    }
    return { renderer, scene, cam, BASE, toWorld };
  }
  // personagem: bolinha brilhante com olhos que piscam e sorriso. update(t, cam, {wide, happy})
  function character(hex, rgbGlow, size = .35) {
    const g = new THREE.Group(), face = new THREE.Group(); g.add(face);
    const core = new THREE.Mesh(new THREE.SphereGeometry(size, 48, 24), new THREE.MeshBasicMaterial({ color: hex }));
    face.add(core); const halo = glow(rgbGlow, size * 6, .9); g.add(halo);
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff }), black = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const eyes = [-1, 1].map(sx => { const e = new THREE.Group(); const w = new THREE.Mesh(new THREE.SphereGeometry(size * .28, 24, 12), white); e.add(w);
      const p = new THREE.Mesh(new THREE.SphereGeometry(size * .15, 16, 8), black); p.position.z = size * .2; e.add(p);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(size * .05, 8, 6), white); sh.position.set(size * .05, size * .06, size * .33); e.add(sh);
      e.position.set(sx * size * .36, size * .18, size * .82); face.add(e); return e; });
    const smile = new THREE.Mesh(new THREE.TorusGeometry(size * .22, size * .045, 8, 24, Math.PI), black);
    smile.rotation.z = Math.PI; smile.position.set(0, -size * .2, size * .93); face.add(smile);
    function update(t, cam, o = {}) {
      face.lookAt(cam.position);  // sempre olhando para a camera
      const ph = (t + (o.seed || 0)) % 3.3, blink = ph < .14 ? Math.max(.08, Math.abs(ph - .07) / .07) : 1;
      const wide = o.wide ? 1.45 : 1;
      eyes.forEach(e => e.scale.set(wide, wide * blink, wide));
      smile.visible = !o.wide; smile.scale.setScalar(o.happy ? 1.35 : 1);
      halo.material.opacity = .75 + .15 * Math.sin(t * 4);
    }
    return { group: g, core, halo, update };
  }
  // silhueta simples de crianca (planos pretos), de frente para +z
  function kid(hex = 0x050508) {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: hex });
    const head = new THREE.Mesh(new THREE.CircleGeometry(.32, 40), m); head.position.y = 1.55; g.add(head);
    const body = new THREE.Mesh(new THREE.PlaneGeometry(.62, .95), m); body.position.y = .85; g.add(body);
    const bodyTop = new THREE.Mesh(new THREE.CircleGeometry(.31, 32), m); bodyTop.position.y = 1.3; g.add(bodyTop);
    [-.17, .17].forEach(x => { const l = new THREE.Mesh(new THREE.PlaneGeometry(.18, .5), m); l.position.set(x, .2, 0); g.add(l); });
    const arm = new THREE.Mesh(new THREE.PlaneGeometry(.14, .62), m); arm.position.set(.42, 1.3, 0); arm.rotation.z = -2.4; g.add(arm);
    return g;
  }
  return { W, H, rng, cl, ss, lerp, noise, planetTex, glowTex, glow, sphere, stars, setup, character, kid };
})();
