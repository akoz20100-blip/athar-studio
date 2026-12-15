// Glass objects (Three.js MeshPhysicalMaterial with transmission) replace the hairline line figures.
// One shared transparent canvas is laid over the page; each .fig box gets its own scene drawn through a scissor.
// Motion: gentle float, tilt toward the pointer, a soft bounce on click or tap. Reduced motion: a still pose, tilt/bounce only on input.
import * as T from "./assets/vendor/three.module.min.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const figs = [...document.querySelectorAll("[data-fig]")].filter((el) => ["camera", "cam360", "notebook", "easel", "reel", "lens", "clapper", "frame", "pen", "swatch"].includes(el.dataset.fig));
if (!figs.length) throw new Error("no figures");

let renderer;
try {
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
} catch (e) { renderer = null; }
if (!renderer) { console.warn("WebGL unavailable: glass figures skipped"); }
else start();

function start() {
  const canvas = renderer.domElement;
  canvas.className = "glass-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);
  const size = () => { renderer.setPixelRatio(dpr()); renderer.setSize(innerWidth, innerHeight, false); canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px"; };
  size();

  // ---- environment: soft studio panels in the palette, so glass has something to reflect ----
  const envScene = new T.Scene();
  envScene.background = new T.Color(0x00272c);
  const panel = (c, w, h, x, y, z, i) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(0xffffff, 8, 3, 0, 6, 2, 3);
  panel(0x006eaf, 4, 8, -7, 0, 2, 2.2);
  panel(0xf2c314, 3, 5, 7, 1, 3, 1.6);
  panel(0x482d48, 8, 3, 0, -6, 0, 1.6);
  panel(0xffffff, 6, 1.2, 0, 1, -7, 1.8);
  const env = new T.PMREMGenerator(renderer).fromScene(envScene, 0.04).texture;

  // ---- helpers ----
  const rbox = (w, h, d, r = 0.12, b = 0.06) => {
    const s = new T.Shape(), x = -w / 2 + b, y = -h / 2 + b, ww = w - 2 * b, hh = h - 2 * b, rr = Math.max(0.001, r - b);
    s.moveTo(x + rr, y); s.lineTo(x + ww - rr, y); s.quadraticCurveTo(x + ww, y, x + ww, y + rr);
    s.lineTo(x + ww, y + hh - rr); s.quadraticCurveTo(x + ww, y + hh, x + ww - rr, y + hh);
    s.lineTo(x + rr, y + hh); s.quadraticCurveTo(x, y + hh, x, y + hh - rr);
    s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 10 });
    g.translate(0, 0, -(d - 2 * b) / 2);
    return g;
  };
  const glass = (tint, att = 0.9) => new T.MeshPhysicalMaterial({
    color: 0xffffff, transmission: 1, thickness: 0.7, roughness: 0.06, ior: 1.5, metalness: 0,
    attenuationColor: new T.Color(tint), attenuationDistance: att, clearcoat: 1, clearcoatRoughness: 0.04,
    specularIntensity: 1, envMapIntensity: 1.6, iridescence: 0.25, iridescenceIOR: 1.3,
  });
  const solid = (c, rough = 0.35, metal = 0) => new T.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: metal, clearcoat: 0.6, envMapIntensity: 1.2 });
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

  // ---- objects (each fits roughly a 2.4 unit box) ----
  function makeCamera() {
    const g = new T.Group(), body = glass(0x6fd3d9, 1.2);
    add(g, rbox(2.3, 1.45, 0.95, 0.25, 0.08), body, 0, -0.1, 0);
    add(g, rbox(0.8, 0.34, 0.6, 0.12, 0.05), body, -0.55, 0.78, 0);               // prism hump
    add(g, new T.CylinderGeometry(0.13, 0.13, 0.16, 24), solid(0xf2c314, 0.3), 0.7, 0.72, 0);   // shutter button
    add(g, new T.CylinderGeometry(0.22, 0.22, 0.14, 28), solid(0xea5225, 0.35), 0.95, 0.68, 0); // mode dial
    const lens = new T.Group(); lens.rotation.x = Math.PI / 2; lens.position.set(0, -0.1, 0.48); g.add(lens);
    add(lens, new T.CylinderGeometry(0.68, 0.72, 0.5, 48), glass(0x2b3994, 0.6), 0, 0.2, 0);
    add(lens, new T.TorusGeometry(0.7, 0.05, 16, 48), solid(0xfefefe, 0.15, 1), 0, 0.46, 0).rotation.x = Math.PI / 2;
    add(lens, new T.CylinderGeometry(0.42, 0.42, 0.06, 40), solid(0x080500, 0.05, 0.4), 0, 0.46, 0);
    add(lens, new T.SphereGeometry(0.3, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), glass(0x006eaf, 0.3), 0, 0.48, 0);
    add(g, new T.CylinderGeometry(0.12, 0.12, 0.05, 20), solid(0xea5225, 0.3), -0.85, 0.35, 0.49).rotation.x = Math.PI / 2; // red dot
    g.scale.setScalar(0.92);
    return g;
  }
  function makeNotebook() {
    const g = new T.Group();
    add(g, rbox(1.55, 2.1, 0.34, 0.14, 0.07), glass(0xb87ab8, 1.0), 0, 0, 0);
    add(g, rbox(1.3, 1.85, 0.2, 0.06, 0.02), solid(0xfefefe, 0.7), 0.06, 0, 0.0).scale.set(1, 1, 0.9);
    const ring = glass(0xfefefe, 3);
    for (let i = 0; i < 7; i++) add(g, new T.TorusGeometry(0.1, 0.028, 12, 24), solid(0xf2c314, 0.2, 0.6), -0.78, 0.8 - i * 0.27, 0).rotation.y = Math.PI / 2;
    add(g, rbox(0.1, 2.14, 0.4, 0.04, 0.02), solid(0xea5225, 0.3), 0.5, 0, 0);       // elastic band
    add(g, rbox(0.22, 0.7, 0.04, 0.02, 0.01), solid(0xf2c314, 0.4), 0.2, 1.3, 0.12);  // bookmark
    add(g, new T.PlaneGeometry(0.5, 0.5), new T.MeshBasicMaterial({ color: 0xfefefe, transparent: true, opacity: 0.0 }), 0, 0, 0.2);
    g.rotation.z = -0.12; g.scale.setScalar(0.95);
    return g;
  }
  function makeEasel() {
    const g = new T.Group(), frame = glass(0x6fd3d9, 1.2), leg = (x, z, rz, rx, len = 2.5) => {
      const m = add(g, new T.CylinderGeometry(0.09, 0.09, len, 14), frame, x, -0.1, z); m.rotation.z = rz; m.rotation.x = rx; };
    leg(-0.7, -0.05, 0.16, 0.0); leg(0.7, -0.05, -0.16, 0.0); leg(0, -0.45, 0, -0.38, 2.3);   // two front legs + back leg
    add(g, rbox(1.6, 1.25, 0.1, 0.07, 0.04), glass(0xf2c314, 2.2), 0, 0.28, 0.12);             // canvas board
    const tex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
      const gr = x.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, "#ea5225"); gr.addColorStop(.5, "#482d48"); gr.addColorStop(1, "#006eaf");
      x.fillStyle = gr; x.fillRect(0, 0, 128, 128); x.fillStyle = "#f2c314"; x.beginPath(); x.arc(86, 40, 16, 0, 7); x.fill();
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
    add(g, new T.PlaneGeometry(1.2, 0.85), new T.MeshStandardMaterial({ map: tex, roughness: 0.5 }), 0, 0.3, 0.19);
    add(g, rbox(1.5, 0.12, 0.34, 0.05, 0.03), glass(0xfefefe, 1.2), 0, -0.52, 0.2);             // paint tray
    add(g, rbox(0.42, 0.1, 0.1, 0.03, 0.02), solid(0xea5225, 0.3), 0.1, 0.84, 0.0);              // top clamp
    g.scale.setScalar(0.88);
    return g;
  }
  function makeCam360() {
    // Insta360 Luna Ultra: tall rounded grip (169.9 x 52.4 x 38.5 mm), 2-inch screen on the front of the grip,
    // controls below it, a three-axis gimbal on top holding a horizontal head with two lenses side by side (main + tele).
    const g = new T.Group(), body = glass(0x6fd3d9, 1.4), dark = solid(0x080500, 0.08, 0.3);
    add(g, rbox(1.05, 2.45, 0.77, 0.4, 0.12), body, 0, -0.62, 0);                         // grip
    add(g, rbox(0.9, 0.78, 0.08, 0.1, 0.03), glass(0xfefefe, 2), 0, 0.12, 0.4);            // screen module frame
    add(g, rbox(0.78, 0.66, 0.04, 0.08, 0.015), dark, 0, 0.12, 0.45);                      // 2-inch screen
    add(g, new T.CylinderGeometry(0.11, 0.12, 0.08, 24), dark, 0, -0.5, 0.4).rotation.x = Math.PI / 2;        // joystick base
    add(g, new T.SphereGeometry(0.07, 20, 14), solid(0xfefefe, 0.3), 0, -0.5, 0.46);                          // joystick
    add(g, new T.CylinderGeometry(0.07, 0.07, 0.05, 20), solid(0xf2c314, 0.3), -0.3, -0.5, 0.39).rotation.x = Math.PI / 2;  // custom button
    add(g, new T.CylinderGeometry(0.07, 0.07, 0.05, 20), solid(0xf2c314, 0.3), 0.3, -0.5, 0.39).rotation.x = Math.PI / 2;   // custom button
    add(g, new T.CylinderGeometry(0.14, 0.14, 0.06, 28), solid(0xea5225, 0.3), 0, -0.88, 0.39).rotation.x = Math.PI / 2;    // shutter
    add(g, rbox(0.06, 0.5, 0.14, 0.03, 0.01), dark, 0.54, -0.2, 0);                       // zoom slider on the side
    // gimbal: yaw motor on the grip, an arm up the side, a roll motor, and the camera head
    add(g, new T.CylinderGeometry(0.3, 0.32, 0.22, 36), body, 0, 0.72, 0);
    add(g, rbox(0.2, 0.7, 0.32, 0.09, 0.04), body, 0.42, 1.0, 0);
    add(g, new T.CylinderGeometry(0.17, 0.17, 0.16, 28), body, 0.42, 1.35, 0).rotation.z = Math.PI / 2;
    const head = new T.Group(); head.position.set(-0.02, 1.35, 0); g.add(head);
    add(head, rbox(0.82, 0.5, 0.52, 0.18, 0.06), body, 0, 0, 0);
    [[-0.17, 0.15], [0.17, 0.11]].forEach(([x, r]) => {                                   // main lens + telephoto, side by side
      const l = new T.Group(); l.position.set(x, 0, 0.27); l.rotation.x = Math.PI / 2; head.add(l);
      add(l, new T.CylinderGeometry(r + 0.04, r + 0.05, 0.06, 36), solid(0xf2c314, 0.2, 0.6), 0, 0.02, 0);
      add(l, new T.SphereGeometry(r, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass(0x2b3994, 0.3), 0, 0.04, 0);
      add(l, new T.CylinderGeometry(r * 0.45, r * 0.45, 0.02, 24), dark, 0, 0.06, 0);
    });
    g.scale.setScalar(0.92); g.position.y = 0.12;
    return g;
  }
  // ---- small hero companions (draggable) ----
  function makeReel() {                                       // film reel: glass disc, five holes, hub, a tail of film
    const g = new T.Group(), disc = glass(0x6fd3d9, 1.0);
    const s = new T.Shape(); s.absarc(0, 0, 1.05, 0, Math.PI * 2, false);
    for (let i = 0; i < 5; i++) { const h = new T.Path(), a = i * Math.PI * 2 / 5; h.absarc(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0.24, 0, Math.PI * 2, true); s.holes.push(h); }
    const geo = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 36 }); geo.translate(0, 0, -0.08);
    add(g, geo, disc);
    add(g, new T.CylinderGeometry(0.2, 0.2, 0.34, 28), solid(0xf2c314, 0.25, 0.6), 0, 0, 0).rotation.x = Math.PI / 2;
    add(g, new T.TorusGeometry(1.06, 0.05, 12, 64), solid(0xea5225, 0.3), 0, 0, 0);
    add(g, rbox(0.9, 0.34, 0.03, 0.02, 0.01), solid(0x080500, 0.2, 0.2), 0.75, -1.05, 0).rotation.z = -0.35;
    return g;
  }
  function makeLens() {                                       // a prime lens standing up, glass front element
    const g = new T.Group(); g.rotation.x = Math.PI / 2;
    add(g, new T.CylinderGeometry(0.78, 0.78, 1.1, 48), glass(0x2b3994, 0.7), 0, 0, 0);
    add(g, new T.CylinderGeometry(0.82, 0.82, 0.22, 48), solid(0x080500, 0.4, 0.2), 0, -0.2, 0);
    add(g, new T.TorusGeometry(0.8, 0.05, 12, 48), solid(0xea5225, 0.3), 0, 0.42, 0).rotation.x = Math.PI / 2;
    add(g, new T.SphereGeometry(0.62, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glass(0x006eaf, 0.3), 0, 0.55, 0);
    return g;
  }
  function makeClapper() {                                    // clapperboard: glass slate, striped open stick
    const g = new T.Group(), slate = glass(0xb87ab8, 1.1);
    add(g, rbox(1.9, 1.3, 0.18, 0.1, 0.05), slate, 0, -0.3, 0);
    const stick = new T.Group(); stick.position.set(-0.95, 0.45, 0); stick.rotation.z = 0.32; g.add(stick);
    add(stick, rbox(1.9, 0.32, 0.18, 0.05, 0.03), solid(0x080500, 0.3), 0.95, 0.16, 0);
    for (let i = 0; i < 4; i++) add(stick, new T.BoxGeometry(0.2, 0.33, 0.19), solid(0xfefefe, 0.4), 0.3 + i * 0.45, 0.16, 0).rotation.z = 0.5;
    add(g, new T.CylinderGeometry(0.08, 0.08, 0.22, 16), solid(0xf2c314, 0.3, 0.6), -0.9, 0.45, 0).rotation.x = Math.PI / 2;
    return g;
  }
  function makeFrame() {                                      // picture frame with a little sunset
    const g = new T.Group();
    const s = new T.Shape(); s.moveTo(-0.95, -1.15); s.lineTo(0.95, -1.15); s.lineTo(0.95, 1.15); s.lineTo(-0.95, 1.15); s.lineTo(-0.95, -1.15);
    const h = new T.Path(); h.moveTo(-0.65, -0.85); h.lineTo(-0.65, 0.85); h.lineTo(0.65, 0.85); h.lineTo(0.65, -0.85); h.lineTo(-0.65, -0.85); s.holes.push(h);
    const geo = new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }); geo.translate(0, 0, -0.1);
    add(g, geo, glass(0xf2c314, 1.6));
    const c = document.createElement("canvas"); c.width = 64; c.height = 84; const x = c.getContext("2d");
    const gr = x.createLinearGradient(0, 0, 0, 84); gr.addColorStop(0, "#006eaf"); gr.addColorStop(1, "#482d48"); x.fillStyle = gr; x.fillRect(0, 0, 64, 84);
    x.fillStyle = "#ea5225"; x.beginPath(); x.arc(32, 50, 13, 0, 7); x.fill(); x.fillStyle = "#2b3994"; x.fillRect(0, 56, 64, 28);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    add(g, new T.PlaneGeometry(1.3, 1.7), new T.MeshStandardMaterial({ map: t, roughness: 0.6 }), 0, 0, -0.02);
    return g;
  }
  function makePen() {                                        // design pen-tool nib (the bezier pen)
    const g = new T.Group(), s = new T.Shape();
    s.moveTo(0, -1.2); s.quadraticCurveTo(0.75, -0.1, 0.55, 0.55); s.lineTo(-0.55, 0.55); s.quadraticCurveTo(-0.75, -0.1, 0, -1.2);
    const geo = new T.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4, curveSegments: 20 }); geo.translate(0, 0, -0.11);
    add(g, geo, glass(0x6fd3d9, 1.1));
    add(g, rbox(1.2, 0.42, 0.34, 0.1, 0.05), solid(0x080500, 0.3, 0.2), 0, 0.82, 0);
    add(g, new T.SphereGeometry(0.12, 20, 14), solid(0xf2c314, 0.25, 0.6), 0, -0.2, 0.12);
    add(g, rbox(0.04, 0.7, 0.05, 0.02, 0.01), solid(0xf2c314, 0.25, 0.6), 0, -0.68, 0.13);
    g.rotation.z = -0.5;
    return g;
  }
  function makeSwatch() {                                     // colour swatch fan in the palette
    const g = new T.Group(), cols = [0x006eaf, 0x2b3994, 0x482d48, 0xea5225, 0xf2c314];
    cols.forEach((c, i) => {
      const leaf = new T.Group(); leaf.position.set(0, -0.95, i * 0.07 - 0.14); leaf.rotation.z = (i - 2) * 0.28; g.add(leaf);
      add(leaf, rbox(0.52, 1.9, 0.07, 0.12, 0.025), glass(c, 0.5), 0, 0.95, 0);
    });
    add(g, new T.CylinderGeometry(0.1, 0.1, 0.5, 20), solid(0xfefefe, 0.2, 1), 0, -0.75, 0).rotation.x = Math.PI / 2;
    return g;
  }
  const makers = { camera: makeCamera, cam360: makeCam360, notebook: makeNotebook, easel: makeEasel,
    reel: makeReel, lens: makeLens, clapper: makeClapper, frame: makeFrame, pen: makePen, swatch: makeSwatch };

  // ---- backdrop plate: the card colour plus soft palette blobs, so the glass has colour to show through ----
  function plate(el, kind) {
    const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
    const base = getComputedStyle(el.closest(".contact") || el.closest(".side,.sv,.services-block") || document.body).backgroundColor;
    x.fillStyle = /rgba\(0, 0, 0, 0\)|transparent/.test(base) ? "#033940" : base; x.fillRect(0, 0, 256, 256);
    const blob = (cx, cy, r, col) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); };
    blob(100, 110, 95, "rgba(43,57,148,.9)"); blob(160, 170, 80, "rgba(234,82,37,.55)"); blob(150, 90, 70, "rgba(0,110,175,.8)"); blob(95, 165, 60, "rgba(242,195,20,.45)");
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  const items = figs.map((el) => {
    const scene = new T.Scene(); scene.environment = env;
    const cam = new T.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0, 6.7);
    // no backdrop plate: the glass sits straight on the page
    const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 4, 6); scene.add(key);
    const rim = new T.DirectionalLight(0x6fd3d9, 2); rim.position.set(4, -2, -3); scene.add(rim);
    const obj = makers[el.dataset.fig](); const pivot = new T.Group(); pivot.add(obj); scene.add(pivot);
    el.setAttribute("role", "img"); if (el.dataset.label) el.setAttribute("aria-label", el.dataset.label);
    return { el, scene, cam, pivot, rx: 0, ry: 0, bounce: 0, bv: 0, seed: Math.random() * 6, rect: null };
  });

  // ---- input ----
  const ptr = { x: innerWidth / 2, y: innerHeight / 2, on: false };
  addEventListener("pointermove", (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; kick(); }, { passive: true });
  addEventListener("pointerdown", (e) => {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true;
    items.forEach((it) => { const r = it.el.getBoundingClientRect(); if (e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6) it.bv = 0.9; });
    kick();
  }, { passive: true });
  // drag: the small hero companions follow the pointer (mouse or touch); glass reads their box every frame
  document.querySelectorAll(".fig-toy").forEach((el) => {
    let sx = 0, sy = 0, ox = 0, oy = 0, id = null;
    el.addEventListener("pointerdown", (e) => {
      id = e.pointerId; sx = e.clientX; sy = e.clientY; ox = +el.dataset.dx || 0; oy = +el.dataset.dy || 0;
      el.classList.add("is-drag"); e.preventDefault(); try { el.setPointerCapture(id); } catch (_) {}
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      const dx = ox + e.clientX - sx, dy = oy + e.clientY - sy;
      el.dataset.dx = dx; el.dataset.dy = dy; el.style.translate = `${dx}px ${dy}px`; kick();
    });
    const end = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove("is-drag"); kick(); };
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  });
  addEventListener("resize", () => { size(); kick(); });
  addEventListener("scroll", () => kick(), { passive: true });
  reduce.addEventListener && reduce.addEventListener("change", kick);

  let raf = 0, last = 0, idleUntil = 0;
  function kick() { idleUntil = performance.now() + 1800; if (!raf) raf = requestAnimationFrame(frame); }

  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const t = now / 1000, still = reduce.matches;
    renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true);
    let moving = false;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      if (r.width < 4 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      // tilt: toward the pointer, softly clamped; the glass leans as if watching it
      const dx = ptr.on ? (ptr.x - (r.left + r.width / 2)) / (innerWidth * 0.45) : 0;
      const dy = ptr.on ? (ptr.y - (r.top + r.height / 2)) / (innerHeight * 0.45) : 0;
      const tx = Math.max(-1, Math.min(1, dy)) * 0.55, ty = Math.max(-1, Math.min(1, dx)) * 0.8;
      it.rx += (tx - it.rx) * Math.min(1, dt * 6); it.ry += (ty - it.ry) * Math.min(1, dt * 6);
      // bounce: a damped spring on scale
      it.bv += (-it.bounce * 90 - it.bv * 9) * dt; it.bounce += it.bv * dt;
      const fl = still ? 0 : Math.sin(t * 1.2 + it.seed);
      const spin = !still && it.el.dataset.fig === "cam360" ? t * 0.9 : 0;
      it.pivot.rotation.set(-0.12 + it.rx + (still ? 0 : Math.sin(t * 0.8 + it.seed) * 0.06), -0.35 + it.ry + spin + (still ? 0 : Math.cos(t * 0.6 + it.seed) * 0.08), 0);
      it.pivot.position.y = fl * 0.12; it.pivot.scale.setScalar(1 + it.bounce * 0.28);
      const x = Math.round(r.left), y = Math.round(innerHeight - r.bottom), w = Math.round(r.width), h = Math.round(r.height);
      renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
      it.cam.aspect = w / h; it.cam.updateProjectionMatrix();
      renderer.render(it.scene, it.cam);
      if (Math.abs(it.bounce) > 0.002 || Math.abs(it.bv) > 0.01 || Math.abs(tx - it.rx) > 0.003 || Math.abs(ty - it.ry) > 0.003) moving = true;
    }
    if (!still || moving || now < idleUntil) raf = requestAnimationFrame(frame);
  }
  kick();
  window.__glass = { items, renderer };
}
