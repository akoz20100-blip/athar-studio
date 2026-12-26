// صنعة's own toys: the mint camera, the film reel, the clapperboard, the colour fan, the pen, the easel. Pure geometry and materials,
// shared by the live first screen (hero.js) and by the page that renders the still pictures. `seeWall` lets the caller add its own light to a material.
export function kit(T, seeWall = (m) => m) {
  const plastic = (c, rough = 0.42, o = {}) => seeWall(new T.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.55, clearcoatRoughness: 0.16, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new T.Color(c), ...o }));
  const metal = (c, rough = 0.28) => seeWall(new T.MeshPhysicalMaterial({ color: c, roughness: rough, metalness: 1 }), 1.4, 0.4);
  const rubber = (c, rough = 0.7) => seeWall(new T.MeshPhysicalMaterial({ color: c, roughness: rough }), 0.3);
  const M = {
    mint: plastic(0x9be4e2, 0.34), mintDeep: plastic(0x54aab0, 0.45), ink: rubber(0x0b1517, 0.5), black: plastic(0x05080a, 0.12, { clearcoat: 1, clearcoatRoughness: 0.03, sheen: 0 }),
    sun: plastic(0xf2c314, 0.38), coral: plastic(0xea5225, 0.36), plum: plastic(0x9a6aa6, 0.44), fog: plastic(0xe8efea, 0.4), steel: metal(0xb9c6c4), gold: metal(0xe3b94a, 0.24),
    blue: plastic(0x1f6fb2, 0.42), indigo: plastic(0x2b3994, 0.42),
  };

  // ---------- geometry helpers ----------
  const rr = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
  // a slab: rounded rectangle w × h, thickness d along z, every edge turned with radius b. Exact normals, so the light runs over it without a seam.
  const slab = (w, h, d, r, b = 0.05, seg = 7) => {
    b = Math.min(b, d / 2 - 1e-4); r = Math.max(r, b + 1e-3); const q = r - b, X = w / 2 - r, Y = h / 2 - r, K = 14, ring = [];
    [[X, Y, 0], [-X, Y, 1], [-X, -Y, 2], [X, -Y, 3]].forEach(([x, y, k]) => { for (let i = 0; i <= K; i++) { const a = (k + i / K) * Math.PI / 2, c = Math.cos(a), n = Math.sin(a); ring.push([x + c * q, y + n * q, c, n]); } });
    const N = ring.length, P = [], G = [], I = [], uv = [], rows = [];
    for (let j = 0; j <= seg; j++) rows.push([Math.sin(j / seg * Math.PI / 2), Math.cos(j / seg * Math.PI / 2), 1]);
    for (let j = seg; j >= 0; j--) rows.push([Math.sin(j / seg * Math.PI / 2), -Math.cos(j / seg * Math.PI / 2), -1]);
    rows.forEach(([o, z, side]) => ring.forEach(([x, y, c, n]) => { const px = x + c * b * o, py = y + n * b * o; P.push(px, py, side * (d / 2 - b) + z * b); G.push(c * o, n * o, z); uv.push(px / w + 0.5, py / h + 0.5); }));
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, e = j * N + (i + 1) % N; I.push(a, a + N, e, e, a + N, e + N); }
    [[0, 1], [rows.length - 1, -1]].forEach(([j, z]) => { const c = P.length / 3; P.push(0, 0, z * d / 2); G.push(0, 0, z); uv.push(0.5, 0.5); for (let i = 0; i < N; i++) { const a = j * N + i, e = j * N + (i + 1) % N; z > 0 ? I.push(c, a, e) : I.push(c, e, a); } });
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(G, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(I); return g;
  };
  const post = (w, h, d, r, b = 0.12) => slab(w, d, h, r, b, 10).rotateX(-Math.PI / 2);   // same, standing up: w × d footprint, h tall
  const cyl = (r1, r2, h, s = 56) => new T.CylinderGeometry(r1, r2, h, s);
  const lathe = (pts, s = 64) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), s);
  const puck = (r, h, b = 0.03) => { const p = [[0, 0]], n = 6; p.push([r - b, 0]); for (let i = 1; i <= n; i++) p.push([r - b + b * Math.sin(i / n * Math.PI / 2), b - b * Math.cos(i / n * Math.PI / 2)]); for (let i = 0; i <= n; i++) p.push([r - b + b * Math.cos(i / n * Math.PI / 2), h - b + b * Math.sin(i / n * Math.PI / 2)]); p.push([0, h]); return lathe(p); };
  const put = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const Q = Math.PI / 2;

  const group = (f) => { const g = new T.Group(); f(g); return g; };

  function camera(screenMat) {
    // ---------- the camera. +z of the grip looks at the visitor (its own screen); the head is free ----------
    const toy = new T.Group(), grip = new T.Group(), neck = new T.Group(), head = new T.Group();
    toy.add(grip);
    put(grip, post(1.16, 2.62, 0.86, 0.4, 0.15), M.mint, 0, 1.31, 0);
    put(grip, post(1.175, 0.05, 0.875, 0.4, 0.02), M.mintDeep, 0, 0.42, 0);                       // seam of the battery foot
    const face = 0.43;
    put(grip, slab(0.94, 1.36, 0.05, 0.17, 0.022), M.black, 0, 1.68, face);                        // glass
    put(grip, new T.PlaneGeometry(0.82, 1.24), screenMat, 0, 1.68, face + 0.0265).castShadow = false;
    put(grip, puck(0.17, 0.06, 0.025), M.steel, 0, 0.7, face - 0.01, Q);                            // record button in a steel ring
    put(grip, puck(0.135, 0.09, 0.03), M.coral, 0, 0.7, face - 0.01, Q);
    put(grip, puck(0.07, 0.07, 0.02), M.sun, -0.33, 0.7, face - 0.01, Q);
    put(grip, puck(0.07, 0.07, 0.02), M.sun, 0.33, 0.7, face - 0.01, Q);
    put(grip, slab(0.07, 0.62, 0.22, 0.034, 0.02), M.ink, 0.585, 1.7, 0);                           // zoom slider
    put(grip, puck(0.4, 0.12, 0.05), M.mintDeep, 0, 2.58, 0);                                       // yaw motor
    neck.position.y = 2.7; toy.add(neck);
    put(neck, puck(0.36, 0.13, 0.05), M.mint, 0, 0, 0);
    put(neck, slab(0.2, 1.02, 0.42, 0.1, 0.05), M.mint, 0.68, 0.52, 0);                             // the arm
    put(neck, slab(0.82, 0.2, 0.42, 0.09, 0.05), M.mint, 0.36, 0.1, 0);
    put(neck, puck(0.21, 0.12, 0.04), M.sun, 0.76, 0.76, 0, 0, 0, -Q);                              // pitch motor cap
    head.position.set(0, 0.76, 0); neck.add(head);
    put(head, slab(1.12, 0.84, 0.8, 0.4, 0.24, 14), M.mint);
    put(head, slab(0.92, 0.58, 0.06, 0.29, 0.025), M.black, 0, 0.01, 0.392);                         // the dark face with two eyes
    const glassy = seeWall(new T.MeshPhysicalMaterial({ color: 0x0a1a3a, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 420] }), 1.6);
    [[-0.225, 0.2], [0.245, 0.155]].forEach(([x, r]) => {
      put(head, lathe([[r + 0.055, 0], [r + 0.055, 0.07], [r + 0.03, 0.095], [r, 0.085], [r - 0.02, 0.02], [0, 0.02]]), M.gold, x, 0.01, 0.4, Q);
      put(head, new T.SphereGeometry(r * 0.94, 40, 20, 0, Math.PI * 2, 0, Q).scale(1, 0.42, 1), glassy, x, 0.01, 0.415, Q);
      put(head, new T.SphereGeometry(r * 0.17, 16, 12), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), x - r * 0.3, 0.01 + r * 0.32, 0.415 + r * 0.33).castShadow = false;
    });
    const tally = new T.MeshBasicMaterial({ color: 0xff5a3c, toneMapped: false });
    put(head, puck(0.045, 0.03, 0.012), M.ink, 0.3, 0.12, -0.385, -Q); put(head, new T.SphereGeometry(0.028, 16, 12), tally, 0.3, 0.12, -0.41).castShadow = false;
    { const s = new T.Shape(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + Math.PI / 8, r = i % 2 ? 0.155 : 0.205; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }   // the studio's eight-point star, on the back of the head
      put(head, new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), M.fog, -0.02, 0, -0.392, 0, Math.PI); }

    return { toy, grip, neck, head, tally };
  }
  const reel = () => group((g) => {
    const s = new T.Shape(); s.absarc(0, 0, 0.965, 0, Math.PI * 2); for (let i = 0; i < 5; i++) { const h = new T.Path(), a = i * Math.PI * 0.4 + 0.3; h.absarc(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.27, 0, Math.PI * 2, true); s.holes.push(h); }
    const disc = () => { const e = new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 6, curveSegments: 90 }); e.translate(0, 0, -0.015); return e; };
    put(g, disc(), M.mint, 0, 1, 0.2); put(g, disc(), M.mint, 0, 1, -0.2);
    put(g, cyl(0.84, 0.84, 0.32, 90), M.ink, 0, 1, 0, Q); put(g, puck(0.17, 0.52, 0.04), M.sun, 0, 1, -0.26, Q);
  });
  const clapper = () => group((g) => {
    const k = new T.Group(); k.rotation.x = -0.16; g.add(k);
    put(k, slab(1.9, 1.24, 0.17, 0.13, 0.05), M.plum, 0, 0.64, 0); put(k, slab(1.62, 0.62, 0.02, 0.06, 0.006), M.fog, 0, 0.54, 0.09);
    [0.68, 0.4].forEach((y, i) => put(k, slab(i ? 0.8 : 1.3, 0.05, 0.012, 0.02, 0.004), M.plum, i ? 0.25 : 0, y - 0.02, 0.102));
    const bar = new T.Group(); bar.position.set(-0.9, 1.33, 0); bar.rotation.z = 0.34; k.add(bar); g.userData.bar = bar;
    put(bar, slab(1.9, 0.3, 0.17, 0.07, 0.035), M.ink, 0.92, 0.14, 0); for (let i = 0; i < 4; i++) { const s = new T.Shape(); s.moveTo(-0.12, -0.13); s.lineTo(0.06, -0.13); s.lineTo(0.16, 0.13); s.lineTo(-0.02, 0.13); put(bar, new T.ExtrudeGeometry(s, { depth: 0.178, bevelEnabled: false }), M.fog, 0.3 + i * 0.43, 0.14, -0.089); }
    put(k, puck(0.075, 0.24, 0.02), M.gold, -0.86, 1.33, -0.12, Q);
  });
  const fan = () => group((g) => {
    [M.blue, M.indigo, M.plum, M.coral, M.sun].forEach((m, i) => { const l = new T.Group(); l.position.set(0, 0.16, i * 0.085 - 0.17); l.rotation.z = (2 - i) * 0.29; g.add(l); put(l, slab(0.56, 1.9, 0.075, 0.14, 0.026), m, 0, 0.86, 0); });
    put(g, puck(0.1, 0.52, 0.03), M.steel, 0, 0.22, -0.26, Q);
  });
  return { M, slab, post, cyl, lathe, puck, put, rr, group, camera, reel, clapper, fan, plastic, metal, rubber, Q };
}
