(() => {
// A ring of individually machined fins. One rounded, bevelled mesh is instanced
// around the loop. The lighting rig is analytic so the scene needs no textures.
function fin() {
  const vertices = [], indices = [];
  const corners = 10, steps = 5, count = 4 * (corners + 1);
  const radius = .107, bevel = .010;
  let row = 0;
  for (const side of [-1, 1]) {
    for (let j = 0; j <= steps; j++, row++) {
      const arc = (side < 0 ? j - steps : j) * Math.PI / (2 * steps);
      const r = radius + bevel * (Math.cos(arc) - 1);
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i <= corners; i++) {
          const a = (k + i / corners) * Math.PI / 2;
          const x = Math.cos(a), y = Math.sin(a);
          vertices.push((k === 0 || k === 3 ? 1 : -1) * (.53 - radius) + x * r,
            (k < 2 ? 1 : -1) * (.34 - radius) + y * r,
            side * .008 + bevel * Math.sin(arc),
            x * Math.cos(arc), y * Math.cos(arc), Math.sin(arc));
          if (row) {
            const p = k * (corners + 1) + i, u = row * count + p;
            const v = row * count + (p + 1) % count;
            indices.push(u - count, v - count, u, u, v - count, v);
          }
        }
      }
    }
    const base = (row - 1 - (side === -1 ? steps : 0)) * count;
    for (let i = 1; i < count - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

const loopVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
uniform vec2 viewport, tilt;
uniform float time, blades;
out vec3 N, P;
out float exposure;
mat2 rot(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  float a = float(gl_InstanceID)*6.2831853/blades;
  float twist = 1.5*a+0.17+time*.24;
  vec3 p=position, n=normal;
  p.xy=rot(twist)*p.xy;
  n.xy=rot(twist)*n.xy;
  exposure = mix(1.,smoothstep(.25,.58,length(p.xy)),abs(normal.z));
  p.x += .97;
  p.y += .15*sin(3.*a+time*.34);
  p.xz=rot(a)*p.xz;
  n.xz=rot(a)*n.xz;
  mat2 pitch = rot(.76+tilt.y+.12*sin(time*.35));
  mat2 roll = rot(.57+tilt.x+.13*sin(time*.31));
  p.yz=pitch*p.yz; n.yz=pitch*n.yz;
  p.xy=roll*p.xy; n.xy=roll*n.xy;
  P=p; N=n;
  float d=5.8-p.z;
  vec2 scale= min(viewport.x*.96,viewport.y*1.04)/viewport;
  gl_Position=vec4(p.xy*scale*3.40 + vec2(-.035,.044)*d,-p.z,d);
}`;
// A second, smaller stack echoes the mark beside the contact information.
// It moves with the page scroll, with no continuous animation loop.
const orbVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
uniform float time, blades;
out vec3 N, P;
out float exposure;
mat2 rot(float a) {
  float c=cos(a), s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  float z=(float(gl_InstanceID)+.5)*2./blades - 1.;
  vec3 p=position, n=normal;
  float a=float(gl_VertexID % 44)*6.2831853/44.;
  p.xy=vec2(cos(a),sin(a))*(sqrt(1.-z*z)-.014*(1.-length(n.xy)));
  n.xy=vec2(cos(a),sin(a))*length(n.xy);
  p.z+=z;
  mat2 pitch=rot(.87+.29*sin(time)), roll=rot(.52+time*.42);
  p.xz=pitch*p.xz; n.xz=pitch*n.xz;
  p.xy=roll*p.xy; n.xy=roll*n.xy;
  P=p; N=n;
  exposure=.85;
  gl_Position=vec4(p.xy*.92,-p.z*.5,1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 N, P;
in float exposure;
out vec4 color;
float panel(float x,float size,float blur){
  return 1.-smoothstep(size,size+blur,abs(x));
}
void main(){
  vec3 v=normalize(vec3(0.,0.,5.8)-P), n=normalize(N);
  vec3 r=reflect(-v,n);
  vec3 room=normalize(r+.16*P);
  float y=room.y+.21*room.x;
  float light=.065 + .53*smoothstep(.05,.94,y);
  light+=panel(y-.62,.085,.23)*.86;
  light+=panel(y+.32,.032,.15)*.65;
  light+=panel(room.x-.41,.019,.085)*.53;
  light+=panel(room.x+.78,.04,.09)*.9;
  light*=1.-.84*panel(y-.81,.046,.04);
  vec3 col=vec3(.94,.96,1.)*light;
  float fire=panel(y+.81,.04,.18)+panel(room.x-.85,.03,.07);
  col=mix(col,vec3(1.28,.29,.044)*(.55+.65*panel(y+.67,.1,.19)),min(1.,fire));
  float f=pow(1.-abs(dot(n,v)),3.);
  col=col*(.07+.93*exposure)*(.68+.24*P.z)+f*.08;
  col+=vec3(1.,.14,.01)*.34*smoothstep(.14,1.,-P.y)*exposure;
  color=vec4(col,1.);
}`;

function renderer(canvas, vertex = loopVertex) {
  const gl = canvas.getContext('webgl2', {antialias:true, alpha:true});
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const mesh = fin();
  for (const [target, data] of [[gl.ARRAY_BUFFER, mesh.vertices], [gl.ELEMENT_ARRAY_BUFFER, mesh.indices]]) {
    gl.bindBuffer(target, gl.createBuffer());
    gl.bufferData(target, data, gl.STATIC_DRAW);
  }
  for (const i of [0,1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
  }
  gl.enable(gl.DEPTH_TEST);
  const uniform = key => gl.getUniformLocation(program, key);
  const viewport = uniform('viewport'), tilt = uniform('tilt'), time = uniform('time');
  const blades = vertex === loopVertex ? 92 : 16;
  gl.uniform1f(uniform('blades'), blades);
  return (t, x, y) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(viewport, canvas.width, canvas.height);
    gl.uniform2f(tilt, x, y);
    gl.uniform1f(time, t);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElementsInstanced(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0, blades);
  };
}
const orb = document.querySelector('.orb');
const prefersStill = matchMedia('(prefers-reduced-motion: reduce)');
let drawOrb, orbFrame;
function updateOrb() {
  if (orbFrame) return;
  orbFrame = requestAnimationFrame(() => {
    orbFrame = 0;
    const top = orb.parentElement.getBoundingClientRect().top;
    if (top > innerHeight + 80 || top < -500) return;
    drawOrb ||= renderer(orb, orbVertex);
    if (!drawOrb) return;
    orb.hidden = false;
    drawOrb(prefersStill.matches ? 0 : 2 * (1 - top / innerHeight), 0, 0);
  });
}
window.addEventListener('scroll', updateOrb, {passive:true});
window.addEventListener('resize', updateOrb);
prefersStill.addEventListener('change', updateOrb);
updateOrb();
const canvas = document.querySelector('.art canvas');
const tools = document.querySelector('.art-tools');
const button = tools.querySelector('button');
const motion = prefersStill;
let draw = renderer(canvas);
if (!draw) return; // The CSS poster stays in place on devices without WebGL.
let paused = motion.matches || !!navigator.connection?.saveData;
let visible = true, frame = 0, last = 0, t = 3.4;
let roll = 0, pitch = 0, grab;
function render(now) {
  frame = 0;
  if (!visible || document.hidden || document.querySelector('dialog[open]') || !draw) return;
  if (!paused && !grab) {
    if (last && now - last < 30) { schedule(); return; }
    t += Math.min(60, now - last) * .00066;
    schedule();
  }
  last = now;
  draw(t, roll, pitch);
  canvas.classList.add('ready');
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(render);
}
function update() {
  const ar = document.documentElement.lang === 'ar';
  const label = paused ? (ar ? 'تشغيل الحركة' : 'Play animation') : (ar ? 'إيقاف الحركة' : 'Pause animation');
  button.setAttribute('aria-label', label);
  button.title = label;
  button.querySelector('use').setAttribute('href', paused ? '#play' : '#pause');
  tools.hidden = !draw;
  last = 0;
  schedule();
}
button.onclick = () => { paused = !paused; update(); };
motion.addEventListener('change', () => { paused = motion.matches; update(); });
new MutationObserver(update).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
new MutationObserver(schedule).observe(document.querySelector('dialog'), {attributes:true, attributeFilter:['open']});
document.addEventListener('visibilitychange', schedule);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(canvas);
new ResizeObserver(([{contentRect:box}]) => {
  const ratio = Math.min(2, Math.max(devicePixelRatio, 1.5), 1536 / box.width);
  canvas.width = Math.round(box.width * ratio);
  canvas.height = Math.round(box.height * ratio);
  schedule();
}).observe(canvas);
canvas.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  grab = {x:e.clientX, y:e.clientY, roll, pitch};
});
canvas.addEventListener('pointermove', e => {
  if (!grab || !e.isPrimary) return;
  roll = grab.roll - (e.clientX - grab.x) * 5 / canvas.clientWidth;
  pitch = Math.max(-1.55, Math.min(.9, grab.pitch + (e.clientY - grab.y) * 4 / canvas.clientHeight));
  schedule();
});
canvas.addEventListener('lostpointercapture', () => { grab = null; schedule(); });
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  draw = null;
  canvas.classList.remove('ready');
  update();
});
canvas.addEventListener('webglcontextrestored', () => { draw = renderer(canvas); update(); });
update();
})();
