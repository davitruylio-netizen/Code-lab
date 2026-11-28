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
  return { W, H, rng, cl, ss, lerp, noise, planetTex, glowTex, glow, sphere, stars, setup };
})();
