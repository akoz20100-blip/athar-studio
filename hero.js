// The first screen: صنعة's mint camera stands in an exhibition hall and films a glowing wall that plays our real works.
// Scroll walks the visitor past the camera and into the wall, until the film fills the screen; then the works begin.
// One canvas, one scene, no light baked: the film itself lights the floor and the camera. Everything on screen is placed in
// CSS pixels first (layout()) and turned into metres after, so the picture is composed the same way on every phone.
import * as T from "./assets/vendor/three.module.min.js";
import { kit } from "./toys.js";

const stage = document.querySelector("[data-stage]");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

if (stage) boot();

function boot() {
  const run = stage.closest("[data-run]"), still = stage.querySelector("[data-still]"), video = stage.querySelector("video");
  const wide = matchMedia("(min-width: 1024px)");
  let renderer;
  try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); } catch (e) { document.documentElement.classList.remove("go"); return; }
  const canvas = renderer.domElement;
  canvas.className = "stage-canvas"; canvas.setAttribute("aria-hidden", "true");
  stage.insertBefore(canvas, still.nextSibling);
  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.autoClear = false;

  // ---------- the film: one full picture for the wall, one tiny blurred copy that lights the hall ----------
  const src = () => (wide.matches ? video.dataset.l : video.dataset.p);
  const posterImg = new Image(); posterImg.decoding = "async";
  const posterTex = new T.Texture(posterImg); posterTex.minFilter = T.LinearFilter; posterTex.generateMipmaps = false;
  const film = new T.VideoTexture(video); film.minFilter = film.magFilter = T.LinearFilter; film.generateMipmaps = false;
  const low = document.createElement("canvas"); low.width = low.height = 128;
  const lx = low.getContext("2d", { willReadFrequently: true });
  lx.fillStyle = "#33291c"; lx.fillRect(0, 0, 128, 128);
  const lowTex = new T.CanvasTexture(low); lowTex.minFilter = T.LinearMipmapLinearFilter; lowTex.magFilter = T.LinearFilter; lowTex.generateMipmaps = true;
  const U = {                                              // shared by every surface that sees the wall
    uFilm: { value: posterTex }, uLow: { value: lowTex }, uAvg: { value: new T.Color(0.4, 0.3, 0.18) },
    uWall: { value: new T.Vector4(3.5, 4.4, 0.15, 1) },   // width, height, bottom, film aspect
    uBend: { value: 0.07 }, uP: { value: 0 }, uTime: { value: 0 }, uToy: { value: [new T.Vector4(0, 0, 1, 1), new T.Vector4(0, 0, 1, 1), new T.Vector4(0, 0, 1, 1)] }, uTint: { value: [new T.Color(0.2, 0.42, 0.44), new T.Color(), new T.Color()] },
  };
  let live = false, show = null;
  function feed() {
    const im = live ? video : show ? show.c : (posterImg.complete && posterImg.naturalWidth ? posterImg : null);
    if (!im) return;
    lx.drawImage(im, 0, 0, 128, 128);
    lowTex.needsUpdate = true;
    const d = lx.getImageData(0, 0, 128, 128).data; let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 212) { r += d[i] ** 2.2; g += d[i + 1] ** 2.2; b += d[i + 2] ** 2.2; n++; }
    const k = 1 / (n * 255 ** 2.2), a = U.uAvg.value, s = 0.14;
    a.setRGB(mix(a.r, r * k, s), mix(a.g, g * k, s), mix(a.b, b * k, s));
  }

  // ---------- light that does not come from the film: soft boxes of a photo studio, very low ----------
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 0.05, 200);
  {
    const e = new T.Scene(); e.background = new T.Color(0x02161a);
    const box = (c, i, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    box(0xffffff, 5.2, 5, 2.2, -1, 7, 3.2);                // big soft box overhead, a little to the front
    box(0xdff6ff, 2.6, 1.6, 7, -7, 1.5, 3.4);              // strip on the left
    box(0xffefdc, 1.5, 1.2, 6, 7, 1.2, 3.8);               // strip on the right
    box(0x1c6f77, 1.1, 14, 1.4, 0, -3.5, 6);               // green bounce from the ground
    scene.environment = new T.PMREMGenerator(renderer).fromScene(e, 0.035).texture;
    scene.environmentIntensity = 1.02;
  }
  const key = new T.DirectionalLight(0xfffaf2, 1.9); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  scene.add(key, key.target);

  // ---------- materials: satin toy plastic with a clear coat; the wall is mirrored in the coat and colours the edges ----------
  const seeWall = (m, gloss = 1, spill = 1) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uLow: U.uLow, uAvg: U.uAvg, uWall: U.uWall });
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D uLow; uniform vec3 uAvg; uniform vec4 uWall;")
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        { vec3 P = cameraPosition - vViewPosition, Vw = normalize(vViewPosition), Nw = normal;          // the view never turns, so view space = world space
          vec3 C = vec3(0., uWall.z + uWall.y * .5, 0.), L = normalize(C - P);
          float wrap = clamp((dot(Nw, L) + .35) / 1.35, 0., 1.);
          reflectedLight.directDiffuse += diffuseColor.rgb * uAvg * wrap * wrap * ${(2.6 * spill).toFixed(2)};
          vec3 R = reflect(-Vw, Nw);
          if (R.z < -.02) { vec3 H = P + R * (-P.z / R.z); vec2 q = vec2(H.x / uWall.x + .5, (H.y - uWall.z) / uWall.y);
            vec2 e = smoothstep(vec2(-.12), vec2(.12), q) * smoothstep(vec2(-.12), vec2(.12), 1. - q);
            float f = .05 + .95 * pow(1. - clamp(dot(Nw, Vw), 0., 1.), 4.);
            vec3 w = pow(textureLod(uLow, clamp(q, .02, .98), 1.6 + roughness * 5.).rgb, vec3(2.2));
            reflectedLight.directSpecular += w * e.x * e.y * f * ${(3.4 * gloss).toFixed(2)}; } }`);
    };
    return m;
  };
  const K = kit(T, seeWall), { M, Q } = K;

  // ---------- the camera. +z of the grip looks at the visitor (its own screen); the head is free ----------
  const screenMat = new T.ShaderMaterial({ uniforms: U, toneMapped: false, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 v; uniform sampler2D uFilm; uniform vec4 uWall; uniform float uTime;
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    void main(){ vec2 S = vec2(.82, 1.24), p = (v - .5) * S; float a = S.x / S.y, f = uWall.w; vec2 u = v; if (f > a) u.x = (v.x - .5) * a / f + .5; else u.y = (v.y - .5) * f / a + .5 + (1. - f / a) * .2;
      vec3 c = texture2D(uFilm, u).rgb; float d = box(p, S * .5, .11);
      vec2 k = abs(p) - vec2(.31, .5); float br = step(max(k.x, k.y), 0.) * step(-.012, max(k.x, k.y)) * step(-.09, min(k.x, k.y)); c = mix(c, vec3(1.), br * .85);
      float rec = smoothstep(.034, .026, length(p - vec2(-.26, .42))) * step(.5, fract(uTime * .7)); c = mix(c, vec3(.95, .25, .16), rec);
      gl_FragColor = vec4(mix(c, vec3(.02, .03, .035), smoothstep(-.008, .004, d)), 1.); }` });
  const { toy, neck, head, tally } = K.camera(screenMat); scene.add(toy);

  // ---------- two companions on the floor beside it: the film reel and the clapperboard ----------
  const mates = [
    { i: K.reel(), fx: 0.85, dx: 0.84, y: 0.40, h: 0.33, unit: 2, w: 1.0, turn: -0.5, col: [0.2, 0.42, 0.44] },
    { i: K.clapper(), fx: 0.60, dx: 0.70, y: 0.86, h: 0.27, unit: 1.95, w: 1.9, turn: 0.34, col: [0.36, 0.25, 0.4] },
  ].map((m) => { m.g = new T.Group(); m.g.add(m.i); scene.add(m.g); return m; });
  mates.bar = mates[1].i.userData.bar;

  // ---------- the wall ----------
  const wallGeo = new T.PlaneGeometry(1, 1, 64, 1);
  const wallMat = new T.ShaderMaterial({ uniforms: U, toneMapped: false, transparent: true,
    vertexShader: `varying vec2 v; uniform vec4 uWall; uniform float uBend, uP; void main(){ v = uv; vec3 p = vec3(position.x * uWall.x, uWall.z + (position.y + .5) * uWall.y, 0.); p.z = uBend * p.x * p.x * (1. - uP); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec2 v; uniform sampler2D uFilm; uniform vec4 uWall; uniform float uP, uTime;
    float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    void main(){ vec2 S = uWall.xy; float a = S.x / S.y, f = uWall.w; vec2 u = v; if (f > a) u.x = (v.x - .5) * a / f + .5; else u.y = (v.y - .5) * f / a + .5 + (1. - f / a) * .2;
      vec3 c = texture2D(uFilm, u).rgb; vec2 p = (v - .5) * S; float d = box(p, S * .5, .16 * (1. - uP));
      c *= 1.04; c += .07 * smoothstep(.028, 0., abs(d + .012)) * (1. - uP);                         // the lit edge of the panel
      float w = fwidth(d); gl_FragColor = vec4(c, 1. - smoothstep(-w, w * .5, d)); }` });
  const wall = new T.Mesh(wallGeo, wallMat); wall.frustumCulled = false; wall.renderOrder = 3; scene.add(wall);

  const plinth = new T.Mesh(wallGeo, new T.ShaderMaterial({ uniforms: U, toneMapped: false,
    vertexShader: "varying vec2 v; uniform vec4 uWall; uniform float uBend, uP; void main(){ v = uv; float x = position.x * (uWall.x - .3); gl_Position = projectionMatrix * viewMatrix * vec4(x, (position.y + .5) * uWall.z, uBend * x * x * (1. - uP) - .02, 1.); }",
    fragmentShader: "varying vec2 v; uniform vec3 uAvg; void main(){ gl_FragColor = vec4(vec3(.0, .035, .042) + pow(uAvg, vec3(.4545)) * .10 * v.y, 1.); }" }));
  plinth.frustumCulled = false; plinth.renderOrder = 2; scene.add(plinth);

  // the hall behind it: the page's own green with its blue and plum glows, and the light of the film hanging in the air
  const back = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: { ...U, uRect: { value: new T.Vector4() }, uRes: { value: new T.Vector2() }, uHor: { value: 0.5 } }, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: `varying vec2 v; uniform sampler2D uLow; uniform vec3 uAvg; uniform vec4 uRect; uniform vec2 uRes; uniform float uP;
    float n(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main(){ vec2 px = vec2(v.x, 1. - v.y) * uRes; vec3 g = vec3(0., .153, .173);
      vec2 q = v; g = mix(g, vec3(.169, .224, .58), .30 * smoothstep(.75, 0., distance(q * vec2(1., .8), vec2(.02, .86)))); g = mix(g, vec3(.282, .176, .282), .42 * smoothstep(.7, 0., distance(q * vec2(1., .8), vec2(1.05, .66))));
      vec2 h = (px - uRect.xy) / uRect.zw; vec2 o = max(abs(h) - vec2(.5), 0.) * uRect.zw; float d = length(o) / max(uRect.z, 1.);
      vec3 l = textureLod(uLow, clamp(vec2(h.x + .5, .5 - h.y), .06, .94), 4.2).rgb;
      g += l * .50 * exp(-d * 5.2) + l * .22 * exp(-d * 1.9); g += (n(gl_FragCoord.xy) - .5) / 160.;
      gl_FragColor = vec4(g, 1.); }` }));
  back.frustumCulled = false; back.renderOrder = -10; scene.add(back);

  // the floor: polished, it mirrors the wall (softer the farther from its foot), the camera and its own contact shadow
  const floor = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: { ...U, uCam: { value: new T.Vector3() }, uFar: { value: 1 } }, transparent: true, toneMapped: false,
    vertexShader: "varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `varying vec3 w; uniform sampler2D uLow, uFilm; uniform vec3 uAvg, uCam; uniform vec4 uWall, uToy[3]; uniform vec3 uTint[3]; uniform float uFar, uP;
    float n(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main(){ vec3 V = normalize(w - uCam), R = vec3(V.x, -V.y, V.z);
      float t = -w.z / R.z; vec3 H = w + R * t; vec2 q = vec2(H.x / uWall.x + .5, (H.y - uWall.z) / uWall.y);
      float soft = .02 + clamp(H.y / uWall.y, 0., 1.) * .16; vec2 e = smoothstep(vec2(-soft), vec2(soft), q) * smoothstep(vec2(-soft), vec2(soft), 1. - q);
      float a = uWall.x / uWall.y, f = uWall.w; vec2 u = clamp(q, 0., 1.); if (f > a) u.x = (u.x - .5) * a / f + .5; else u.y = (u.y - .5) * f / a + .5 + (1. - f / a) * .2;
      float lod = .6 + clamp(q.y, 0., 1.) * 4.6; vec3 c = textureLod(uLow, u, lod).rgb;
      float F = mix(.34, .85, pow(1. - clamp(-V.y, 0., 1.), 5.)) * (1. - .62 * clamp(q.y, 0., 1.));
      vec3 lit = pow(uAvg, vec3(.4545)), g = vec3(.0, .112, .128);
      g += lit * .30 * exp(-w.z * .55) * exp(-pow(abs(w.x) / (uWall.x * .75), 2.)) ;
      vec3 o = g + c * e.x * e.y * F;
      for (int i = 0; i < 3; i++) { vec4 O = uToy[i];                                                // each thing on the floor: its mirror image and its shadow
        if (w.z > O.y) { vec3 K = w + R * ((O.y - w.z) / R.z); float s = .02 + K.y * .10; float m = smoothstep(O.z * .5 + s, O.z * .5 - s, abs(K.x - O.x)) * smoothstep(O.w, O.w * .15, K.y); o = mix(o, uTint[i] * (.5 + lit * .7), m * .46); }
        vec2 k = (w.xz - O.xy) / vec2(O.z * .66, O.z * .42); o *= 1. - .8 * exp(-dot(k, k) * 1.6);
        vec2 k2 = (w.xz - O.xy - vec2(0., O.z * .8)) / vec2(O.z * .75, O.z * 1.5); o *= 1. - .34 * exp(-dot(k2, k2) * 1.3); }   // the wall is the lamp, so shadows fall towards us
      float fade = smoothstep(uWall.x * 2.3, uWall.x * .55, abs(w.x)) * smoothstep(-.9, .05, w.z);
      o += (n(gl_FragCoord.xy) - .5) / 160.; gl_FragColor = vec4(o, fade); }` }));
  floor.rotation.x = -Q; floor.renderOrder = 1; floor.frustumCulled = false; scene.add(floor);

  // ---------- composition in CSS pixels, then metres (1 unit = 100 px on the wall at rest) ----------
  const L = {}; const tanF = Math.tan(T.MathUtils.degToRad(13));
  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
    const big = wide.matches, box = stage.getBoundingClientRect(), txt = stage.querySelector("[data-hero-text]"), svh = stage.querySelector("[data-svh]"), dock = (parseFloat(getComputedStyle(stage).getPropertyValue("--dock")) || 0) + (!big && svh ? Math.max(0, H - svh.offsetHeight) : 0);
    const top = !big && txt ? txt.offsetTop + txt.offsetHeight + 28 : H * 0.135;
    const foot = H - dock;                                 // the lowest line the camera may stand on
    let ww, wh;
    if (big) { ww = Math.min(W * 0.80, (H * 0.60) * 16 / 9); wh = ww * 9 / 16; }
    else { const room = foot - top; ww = Math.min(W - 40, 560); wh = clamp(room * 0.74, 200, ww * 1.25); }
    const wy = big ? H * 0.135 : top;
    Object.assign(L, { W, H, big, ww, wh, wx: W / 2, wy, foot: big ? H * 0.90 : foot, d0: H / (2 * tanF * 100) });
    L.w = ww / 100; L.h = wh / 100; L.base = 0.09;
    L.zt = L.d0 * (big ? 0.40 : 0.44); L.k = L.d0 / (L.d0 - L.zt);
    L.eye = Math.max(0.35, (L.foot - (wy + wh) - L.base * 100) / (100 * (L.k - 1)));      // eye height that puts the camera's foot on L.foot
    L.hor = wy + wh + L.base * 100 - L.eye * 100;                                        // where the horizon falls on the screen
    L.toyH = big ? H * 0.56 : clamp(wh * 0.72, 200, 330); L.s = L.toyH / 100 / L.k / 4.0;
    const toyX = big ? W * 0.185 : Math.max(W * 0.205, 74); L.tx = (toyX - W / 2) / 100 / L.k;
    L.hEnd = big ? L.h : L.w * H / W;                    // on a phone the wall grows to the shape of the screen on the way in, so the end shows the film from top to bottom
    const cover = Math.max(W / L.w, H / L.hEnd) * 1.015; L.d1 = H / (2 * tanF * cover);
    U.uWall.value.set(L.w, L.h, L.base, big ? 16 / 9 : 0.8); U.uBend.value = (big ? 0.55 : 0.34) / ((L.w / 2) ** 2);
    toy.scale.setScalar(L.s); toy.position.set(L.tx, 0, L.zt); U.uToy.value[0].set(L.tx, L.zt, 1.16 * L.s, 3.9 * L.s);
    floor.scale.set(L.w * 6, L.d0 * 1.6, 1); floor.position.z = L.d0 * 0.8 - 1.2;
    key.position.set(L.tx - 2.6, 6.2, L.zt + 6.2); key.target.position.set(L.tx, 1.2, L.zt); const c = key.shadow.camera, q = 3.2 * L.s + 0.4; c.left = -q; c.right = q; c.top = 4.4 * L.s; c.bottom = -q; c.near = 1; c.far = 14; c.updateProjectionMatrix();
    mates.forEach((m, i) => {                              // m.y: how far down the strip of floor between the wall and the camera's foot it stands; m.h: its height, as a share of the camera's
      const wb = wy + wh + L.base * 100, Y = mix(wb, L.foot, m.y), k = (Y - L.hor) / (100 * L.eye), X = (big ? m.dx : m.fx) * W;
      m.s = L.toyH * m.h / 100 / L.k / m.unit; m.g.scale.setScalar(m.s); m.home = new T.Vector3((X - W / 2) / 100 / k, 0, L.d0 * (1 - 1 / k)); m.g.position.copy(m.home);
      U.uToy.value[i + 1].set(m.home.x, m.home.z, m.w * m.s, 1.8 * m.s); U.uTint.value[i + 1].setRGB(...m.col); });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
    back.material.uniforms.uRes.value.set(W, H); cam.aspect = W / H;
    stage.style.setProperty("--wall-t", wy + "px");
    dirty = true;
  }

  // ---------- behaviour ----------
  let lit = false, held = false, full = false, p = 0, pT = 0, dirty = true, ready = false, seen = true, raf = 0, last = 0, t0 = performance.now(), nextGlance = 1.0, glance = 0, hop = 0, spin = 0, spinT = 0, clap = 0;
  const aim = { x: 0, y: 0, tx: 0, ty: 0 }, gaze = { yaw: Math.PI - 0.5, pitch: 0, roll: 0 };
  function readScroll() { const r = run.getBoundingClientRect(), span = r.height - stage.clientHeight; pT = span > 8 ? clamp(-(r.top - (parseFloat(getComputedStyle(stage).top) || 0)) / span) : 0; wake(); }
  const vec = new T.Vector3();
  function frame(now) {
    raf = 0; const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const t = (now - t0) / 1000, calm = reduce.matches;
    U.uTime.value = calm ? 0.2 : t;
    p = calm ? 0 : Math.abs(pT - p) < 0.0004 ? pT : mix(p, pT, 1 - Math.exp(-dt * 16));
    const z = ease(clamp(p / 0.9)); U.uP.value = z; const wh = mix(L.h, L.hEnd, z); U.uWall.value.y = wh;
    aim.x += (aim.tx - aim.x) * (1 - Math.exp(-dt * 5)); aim.y += (aim.ty - aim.y) * (1 - Math.exp(-dt * 5)); spin += (spinT - spin) * (1 - Math.exp(-dt * 6)); if (!drag) spinT *= Math.exp(-dt * 1.6);
    // the view: walk in a straight line to the middle of the wall
    const d = Math.exp(mix(Math.log(L.d0), Math.log(L.d1), z)), free = 1 - z;
    cam.position.set(aim.x * 0.42 * free + spin * 1.4 * free, mix(L.eye, L.base + wh / 2, z) + aim.y * 0.12 * free, d);
    const hor = mix(L.hor, L.H / 2, z), shiftX = cam.position.x * (L.H / (2 * tanF)) / d;           // keep the wall in its place while the eye moves sideways
    cam.setViewOffset(L.W, L.H, -shiftX, L.H / 2 - hor, L.W, L.H); cam.updateMatrixWorld();
    floor.material.uniforms.uCam.value.copy(cam.position);
    const f = L.H / (2 * tanF) / d; back.material.uniforms.uRect.value.set(L.W / 2, hor - (L.base + wh / 2 - cam.position.y) * f, L.w * f, wh * f);
    // the head: it watches the wall, now and then turns round to see whether you are watching too
    if (!calm && t > nextGlance && p < 0.2) { glance = 1.7; nextGlance = t + 7.5; }
    glance = Math.max(0, glance - dt); const you = glance > 0 && p < 0.35;
    const yawWall = Math.PI - Math.atan2(-L.tx, L.zt) * 0.9 - aim.x * 0.25, yawYou = 0.32 + aim.x * 0.5;
    const k = 1 - Math.exp(-dt * (you ? 6.5 : 4.2));
    gaze.yaw += ((you ? yawYou : yawWall) - gaze.yaw) * k; gaze.pitch += ((you ? -0.06 - aim.y * 0.2 : -0.12 + Math.sin(t * 0.9) * 0.02 - aim.y * 0.12) - gaze.pitch) * k; gaze.roll += ((you ? 0.13 : Math.sin(t * 0.6) * 0.02) - gaze.roll) * k;
    hop = Math.max(0, hop - dt * 1.7); const h = Math.sin(hop * Math.PI) * 0.34;
    neck.rotation.y = gaze.yaw - toy.rotation.y; head.rotation.set(gaze.pitch, 0, gaze.roll);
    toy.position.y = h * L.s; toy.rotation.y = 0.30 - aim.x * 0.10 - spin * 0.6;
    tally.color.setHex(Math.sin(t * 4.2) > -0.2 ? 0xff5a3c : 0x5a1c12);
    mates.forEach((m) => { m.g.rotation.y = m.turn + aim.x * 0.06 - spin * 0.4; m.up = Math.max(0, (m.up || 0) - dt * 1.7); m.g.position.y = Math.sin(m.up * Math.PI) * 0.5 * m.s; });
    clap = Math.max(0, clap - dt * 2.4); mates.bar.rotation.z = 0.34 * (1 - Math.sin(Math.min(1, clap * 1.25) * Math.PI)) + 0.01;
    if (show) slide(dt);
    if (live || show || dirty) feed();
    renderer.clearDepth(); renderer.render(scene, cam);                                          // a hidden canvas is not emptied between frames: without this the first frame seen keeps old depths
    stage.style.setProperty("--p", p.toFixed(4)); const f1 = p > 0.55; if (f1 !== full) { full = f1; stage.classList.toggle("is-full", full); stage.dispatchEvent(new CustomEvent("stagefull", { detail: full })); }
    if (!ready && lit) { ready = true; stage.classList.add("is-live"); }          // the still picture leaves in one step, once the same picture is on the wall
    dirty = false; tick();
    if (!calm || p !== pT) wake();
  }
  function wake() { if (!raf && seen && !held && L.W && !document.hidden) raf = requestAnimationFrame(frame); }

  // which work is on the wall: the label under it and the caption at full screen follow the film
  const cues = JSON.parse(video.dataset.cues); let now = "";
  function tick() { const s = live ? video.currentTime % (cues[cues.length - 1][0] + 60) : 0; let id = cues[0][1]; for (const c of cues) if (s >= c[0] - 0.02) id = c[1]; if (show) id = SLIDES[show.i]; if (id !== now) { now = id; if (ready && !reduce.matches) clap = 1; stage.dataset.now = id; stage.dispatchEvent(new CustomEvent("nowplaying", { bubbles: true, detail: id })); } }

  // ---------- input: sideways drag turns the scene, vertical scroll is never held ----------
  let drag = null; const hit = new T.Raycaster();
  const at = (e) => { const r = stage.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2]; };
  stage.addEventListener("pointermove", (e) => { const [x, y] = at(e); if (e.pointerType === "mouse" || drag) { aim.tx = x; aim.ty = y; } if (drag) { drag.m += Math.abs(e.movementX || 0); spinT = clamp(drag.s + (e.clientX - drag.x) / L.W * 1.5, -1.1, 1.1); } wake(); }, { passive: true });
  stage.addEventListener("pointerdown", (e) => { if (e.target.closest("a,button")) return; drag = { x: e.clientX, y: e.clientY, s: spinT, m: 0, at: at(e), id: now }; });
  const end = (e) => { if (!drag) return; const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y); const a = drag.at, id = drag.id; drag = null; if (e.pointerType !== "mouse") { aim.tx = aim.ty = 0; }
    if (e.type === "pointerup" && moved < 8) { vec.set(a[0], a[1], 0.5); hit.setFromCamera(new T.Vector2(a[0], a[1]), cam); if (p < 0.5 && hit.intersectObject(toy, true).length) { glance = 2.2; hop = 1; } else if (p < 0.5 && mates.some((m, i) => hit.intersectObject(m.g, true).length && (m.up = 1, i && (clap = 1), true))) { /* a toy was tapped */ } else { const r = back.material.uniforms.uRect.value, x = (a[0] + 1) / 2 * L.W, y = (1 - a[1]) / 2 * L.H; if (Math.abs(x - r.x) < r.z / 2 && Math.abs(y - r.y) < r.w / 2) stage.dispatchEvent(new CustomEvent("openwork", { bubbles: true, detail: id })); } } wake(); };
  addEventListener("pointerup", end); addEventListener("pointercancel", end);
  stage.addEventListener("pointerleave", () => { if (!drag) { aim.tx = aim.ty = 0; } });

  // ---------- start and stop ----------
  stage.addEventListener("hold", (e) => { held = e.detail; if (held) video.pause(); else { play(); last = performance.now(); wake(); } });   // a work is open on top: rest
  function play() { if (reduce.matches || held || !seen || document.hidden) return; const q = video.play(); if (q) q.catch((e) => { if (e.name === "NotAllowedError" && video.readyState > 1) slides(); }); }
  video.addEventListener("canplay", play);                                                       // Safari says no to play() before it has read the film
  for (const k of ["click", "touchend"]) addEventListener(k, () => { if (video.paused && video.src) play(); }, { passive: true });   // and in Low Power Mode it waits for a touch
  // an iPhone in Low Power Mode refuses every film until that touch, and a data saver never asks for it: the wall then shows the same works as slow stills
  const SLIDES = ["finjan", "daraj", "string", "water", "jamal-teaser", "upc-film"], save = !!(navigator.connection && navigator.connection.saveData);
  function slides() {
    if (live || show) return; const c = document.createElement("canvas"), w = wide.matches; c.width = w ? 1280 : 720; c.height = w ? 720 : 900;
    const tex = new T.CanvasTexture(c); tex.minFilter = tex.magFilter = T.LinearFilter; tex.generateMipmaps = false;
    const get = (i) => show.im[i] || (show.im[i] = Object.assign(new Image(), { decoding: "async", src: `assets/reel/${w ? "l" : "p"}-${i}.webp` }));
    show = { c, x: c.getContext("2d"), tex, get, im: [], i: 0, t: 0 }; get(0); get(1); wake();
  }
  function slide(dt) {
    const s = show, HOLD = 3, FADE = 0.45, a = s.get(s.i), j = (s.i + 1) % SLIDES.length, b = s.get(j); if (!a.complete || !a.naturalWidth) return;
    const put = (im, t, o) => { const k = 1 + t * 0.012, w = s.c.width * k, h = s.c.height * k; s.x.globalAlpha = o; s.x.drawImage(im, (s.c.width - w) / 2, (s.c.height - h) / 2, w, h); };
    s.t += dt; const go = b.complete && b.naturalWidth ? clamp((s.t - HOLD) / FADE) : 0; if (!go) s.t = Math.min(s.t, HOLD);
    put(a, s.t, 1); if (go) put(b, s.t - HOLD, ease(go)); if (go === 1) { s.i = j; s.t = FADE; s.get((j + 1) % SLIDES.length); }
    s.tex.needsUpdate = true; U.uFilm.value = s.tex;
  }
  video.addEventListener("playing", () => { if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => { live = true; show = null; U.uFilm.value = film; }); else { live = true; show = null; U.uFilm.value = film; } });
  function choose() { posterImg.src = src().replace(".mp4", ".jpg"); if (!reduce.matches) { live = false; show = null; U.uFilm.value = posterTex; if (save) slides(); else { video.src = src(); play(); } } }
  posterImg.onerror = () => { lit = true; wake(); };
  posterImg.onload = () => { lit = true; posterTex.needsUpdate = true; dirty = true; if (!live && !show) U.uFilm.value = posterTex; for (let i = 0; i < 30; i++) feed(); layout(); wake(); };
  wide.addEventListener("change", choose);
  new IntersectionObserver((s) => { seen = s[0].isIntersecting; if (seen) { play(); wake(); } else video.pause(); }, { rootMargin: "80px" }).observe(stage);
  document.addEventListener("visibilitychange", () => { if (document.hidden) video.pause(); else { play(); last = performance.now(); wake(); } });
  addEventListener("scroll", readScroll, { passive: true });
  new ResizeObserver(() => { layout(); readScroll(); }).observe(stage);
  if (document.fonts) document.fonts.ready.then(() => { layout(); wake(); });
  window.__stage = { L, U, scene, cam, renderer, set(v) { p = pT = v; }, aim, glance(v) { glance = v; }, frame: () => frame(performance.now()) };
  layout(); choose(); readScroll();
}
