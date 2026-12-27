// The 3D object of the first screen: two glass cards, one in front of the other, with two arrows. It is the mark of Flisk Ads.
// fliskTile(canvas, reduced) returns { kick, pause }, or null when the browser has no WebGL. kick() lets the cards change places and return.
window.fliskTile = (canvas, reduced) => {
  const THREE = window.THREE;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  const world = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60), root = new THREE.Group();
  cam.position.set(0, 0, 10.4);
  world.add(root);

  // Soft studio light, baked once into the reflections.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0xb8b4c8);
  const panel = (w, h, x, y, z, v) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  panel(9, 7, -2, 9, 3, 3); panel(4, 9, -9, 1, 5, 2.4); panel(3, 8, 9, 1, 2, 1.3); panel(10, 3, 0, -8, 0, 0.6);
  world.environment = new THREE.PMREMGenerator(renderer).fromScene(studio, 0.05).texture;
  const sun = new THREE.DirectionalLight(0xffffff, 0.55);
  sun.position.set(-4, 6, 7);
  world.add(sun);

  const col = (hex) => new THREE.Color(hex).convertSRGBToLinear();
  const mat = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.24, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.18, envMapIntensity: 0.68, ...o });
  const box = (w, h, r) => {
    const p = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
    p.moveTo(0, -h / 2);
    p.absarc(x, -y, r, -Math.PI / 2, 0); p.absarc(x, y, r, 0, Math.PI / 2);
    p.absarc(-x, y, r, Math.PI / 2, Math.PI); p.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
    p.lineTo(0, -h / 2);
    return p;
  };
  const solid = (shape, depth, bevel) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 24 });
    g.translate(0, 0, -depth / 2);
    return g;
  };

  // Blends a shape from one colour to the other, from its top left to its bottom right, as in the icon.
  const blend = (g, from, to) => {
    g.computeBoundingBox();
    const p = g.attributes.position, c = [], A = col(from), B = col(to), { min, max } = g.boundingBox;
    for (let i = 0; i < p.count; i++) { const k = A.clone().lerp(B, ((p.getX(i) - min.x) / (max.x - min.x) + (max.y - p.getY(i)) / (max.y - min.y)) / 2); c.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  };
  const back = new THREE.Mesh(blend(solid(box(2.25, 1.85, 0.52), 0.26, 0.08), '#a77bff', '#4b5dff'), mat({ color: 0xffffff, vertexColors: true }));
  const front = new THREE.Group();
  root.add(back, front);
  const glass = solid(box(2.55, 2.1, 0.58), 0.05, 0.05);
  const slabs = [...Array(3)].map((_, i) => {
    const m = new THREE.Mesh(glass, mat({ color: col('#a48cff'), transparent: true, opacity: 0.36, depthWrite: false }));
    m.renderOrder = i + 1;
    front.add(m);
    return m;
  });
  const face = new THREE.Mesh(solid(box(2.55, 2.1, 0.58), 0.22, 0.08), mat({ color: col('#ded6ff'), transparent: true, opacity: 0.9 }));
  face.renderOrder = 9;
  front.add(face);

  // The arrows: a card goes one way, a card goes the other.
  const arrow = (y, turn) => {
    const g = new THREE.Group(), ink = mat({ color: col('#4b5dff') });
    const bar = (w, x, dy, angle) => { const m = new THREE.Mesh(solid(box(w, 0.19, 0.094), 0.12, 0.04), ink); m.position.set(x, dy, 0); m.rotation.z = angle; m.renderOrder = 10; g.add(m); };
    bar(1.3, 0, 0, 0); bar(0.5, 0.52, 0.15, -0.785); bar(0.5, 0.52, -0.15, 0.785);
    g.position.set(0, y, 0.3);
    g.rotation.z = turn;
    front.add(g);
    return g;
  };
  const out = arrow(0.36, 0), home = arrow(-0.36, Math.PI);

  // A shadow on the floor.
  const paper = document.createElement('canvas');
  paper.width = paper.height = 128;
  const x = paper.getContext('2d'), fade = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  fade.addColorStop(0, 'rgba(40,24,90,.34)'); fade.addColorStop(1, 'rgba(40,24,90,0)');
  x.fillStyle = fade;
  x.fillRect(0, 0, 128, 128);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.85), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paper), transparent: true, depthWrite: false }));
  shade.position.set(0.1, -2.02, -0.6);
  world.add(shade);

  let kick = 0, tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, seen = true, paused = false, t = 0, last = 0;
  const draw = (now) => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const d = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w * d) || canvas.height !== Math.floor(h * d)) { renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0), ease = (rate) => 1 - Math.exp(-rate * dt);
    last = now;
    if (reduced.matches) { t = 0; kick = 0; } else { t += dt; kick = Math.max(0, kick - dt * 0.8); }
    cx += (tx - cx) * ease(4); cy += (ty - cy) * ease(4);
    const open = Math.sin(kick * Math.PI);
    root.rotation.set(0.08 + cy * 0.2 + Math.sin(t * 0.7) * 0.03, 0.42 + cx * 0.34 + Math.sin(t * 0.5) * 0.08, 0);
    root.position.y = Math.sin(t * 0.9) * 0.05;
    // Out along one diagonal and back: the cards slide past each other.
    back.position.set(0.52 - open * 0.85, 0.52 - open * 0.75, -0.62 - open * 0.25);
    front.position.set(-0.34 + open * 0.6, -0.34 + open * 0.5, 0.2 + open * 0.3);
    slabs.forEach((m, i) => { m.position.z = -0.46 + i * 0.14 - open * (3 - i) * 0.09; });
    out.position.x = open * 0.22;
    home.position.x = -open * 0.22;
    renderer.render(world, cam);
  };
  const loop = (now) => { raf = 0; if (!seen || paused) { last = 0; return; } draw(now); if (!reduced.matches) raf = requestAnimationFrame(loop); };
  const wake = () => { if (!raf && seen && !paused) raf = requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(canvas);
  new ResizeObserver(() => { if (paused) draw(performance.now()); else wake(); }).observe(canvas);
  reduced.addEventListener('change', wake);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
  draw(performance.now());
  return { kick: () => { kick = 1; wake(); }, pause: (on) => { paused = on; wake(); } };
};
