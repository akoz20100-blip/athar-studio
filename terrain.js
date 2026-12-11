// The original terrain mark, projected from a grid of square columns. The same
// orthographic view works on phones without a GPU context or a texture download.
const canvas = document.querySelector(".terrain");
const ctx = canvas?.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const light = navigator.connection?.saveData;
const size = 10;
const span = size / 2;
const {sin, cos, exp, PI} = Math;
let frame = 0, start = 0, last = 0, visible = true;
let point = null, phase = 0;
const columns = [];
for (let i = 0; i < size; i++) {
  for (let j = 0; j < size; j++) columns.push({ x:i + .5 - span, z:j + .5 - span });
}

function draw(t) {
  const w = canvas.width, h = canvas.height;
  const turn = PI * .225 + .095 * sin(t);
  const a = cos(turn), b = sin(turn), slope = .485, rise = .875;
  const scale = w / 15.4;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w / 2, h * .61);
  ctx.scale(scale, scale);

  ctx.save();
  ctx.scale(1, slope);
  ctx.rotate(turn);
  ctx.shadowBlur = 1.1 * scale;
  ctx.shadowOffsetY = scale * .55;
  ctx.shadowColor = "rgba(69, 32, 11, .32)";
  ctx.fillStyle = "#9d7864";
  ctx.fillRect(-4.7, -4.7, 9.4, 9.4);
  ctx.restore();

  // Oblique view from +x,+z. Far columns paint first, so each visible
  // face occludes its neighbour, even when the wave changes height.
  for (const c of columns) {
    c.u = c.x * a - c.z * b;
    c.depth = c.x * b + c.z * a;
  }
  columns.sort((p, q) => p.depth - q.depth);
  const dx = a * .48, dz = b * .48;
  function face(points, fill) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  for (const {x,z,u,depth} of columns) {
    const d = depth * slope;
    const ridge = (x + 1.35 + 1.22 * sin(z * .77 + t) - 1.7 * sin(t)) / 2.54;
    const curl = (z + .5 + 1.45 * cos(t + .4)) / 4.7;
    const hill = exp(-ridge*ridge - curl*curl);
    const swell = exp(-.24 * (x - 2.7)**2 - .12 * (z - 1.8 - 1.2*sin(t))**2);
    const touch = point ? exp(-.21 * ((u - point.x)**2 + (d - point.y)**2)) * (.5 - .5*cos(t)) : 0;
    const wave = Math.min(1.05, hill + .46 * swell + touch * .69);
    const height = .58 + 5.15 * wave;
    const y = d - rise * height;
    const l = [u-dx-dz, y + slope*(dx-dz)], r = [u+dx+dz, y + slope*(dz-dx)];
    const front = [u+dx-dz, y + slope*(dx+dz)], back = [u-dx+dz, y - slope*(dx+dz)];
    const foot = ([px,py]) => [px, py + rise * height];
    const heat = Math.min(1, Math.max(0,(wave - .07)*2.85));
    const shade = (base, hot) => "rgb(" + base.map((v,j) => Math.round(v+(hot[j]-v)*heat)).join(",") + ")";
    const side = (lit, dark) => {
      const gradient = ctx.createLinearGradient(0, y, 0, d + .26);
      gradient.addColorStop(0,lit);
      gradient.addColorStop(1,dark);
      return gradient;
    };
    face([l,front,foot(front),foot(l)],side(shade([230,227,219],[255,101,47]),shade([169,165,156],[184,48,11])));
    face([r,front,foot(front),foot(r)],side(shade([177,174,168],[199,49,14]),shade([126,124,119],[116,22,1])));
    face([l,back,r,front],shade([255,255,252],[255,146-wave*49,86-wave*48]));
    ctx.strokeStyle = "rgba(255,255,255,.52)";
    ctx.lineWidth = .035;
    ctx.stroke();
  }
}
function resize() {
  const pixels = Math.max(2, Math.min(devicePixelRatio || 1, 3));
  canvas.width = Math.round(canvas.clientWidth * pixels);
  canvas.height = Math.round(canvas.clientHeight * pixels);
  draw(phase);
}
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
}
function animate(now) {
  if (!visible || reduced.matches || document.hidden) return stop();
  const elapsed = Math.min(1, (now - start) / 4700);
  if (now - last >= 1000 / 32 || elapsed === 1) {
    last = now;
    phase = 2 * PI * (elapsed - sin(2 * PI * elapsed) / (2 * PI));
    draw(phase);
  }
  frame = elapsed < 1 ? requestAnimationFrame(animate) : 0;
}
function play() {
  if (frame || reduced.matches || light || !visible || document.hidden) return;
  start = performance.now();
  frame = requestAnimationFrame(animate);
}
if (ctx) {
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) play();
      else stop();
    }).observe(canvas);
  } else play();
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : play());
  reduced.addEventListener?.("change", () => {
    if (reduced.matches) { stop(); phase = 0; draw(0); }
    else play();
  });
  function pointAt(e) {
    const box = canvas.getBoundingClientRect();
    point = {x: ((e.clientX-box.left)/box.width-.5)*15.4, y: ((e.clientY-box.top)/box.height-.45)*12};
    play();
  }
  canvas.addEventListener("pointerdown", pointAt, {passive:true});
  canvas.addEventListener("pointermove", pointAt, {passive:true});
  canvas.addEventListener("pointerleave", () => { point = null; });
}
