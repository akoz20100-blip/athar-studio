// node src/build.mjs  →  writes index.html from src/data.mjs, src/shell.html and src/sprite.svg
import fs from "node:fs"; import { createHash } from "node:crypto"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { ROWS, CLIENTS, SERVICES } from "./data.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ar = (s) => String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]);                      // the page writes its numbers the Arabic way
const v = (f) => { const p = path.join(root, f); if (!fs.existsSync(p)) { missing.push(f); return f; } return f + "?v=" + (/\.(js|css)$/.test(f) ? createHash("sha1").update(fs.readFileSync(p)).digest("hex").slice(0, 8) : fs.statSync(p).size.toString(36)); };   // code by its content: a new link of the same length must reach visitors
const missing = [], esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
const LOOPS = new Set(fs.readdirSync(path.join(root, "assets/loop")).filter((f) => f.endsWith(".mp4")).map((f) => f.slice(0, -4)));
const SIZES = "(min-width:1280px) 330px, (min-width:1024px) 46vw, 340px";
const pic = (id, alt, eager) => `<img src="${v(`assets/card/${id}-s.webp`)}" srcset="${v(`assets/card/${id}-s.webp`)} 640w, ${v(`assets/card/${id}.webp`)} 960w" sizes="${SIZES}" width="960" height="1200" alt="${esc(alt)}" ${eager ? "" : 'loading="lazy" '}decoding="async">`;
const card = (w, r, i) => `          <li class="card"><button class="card-b" type="button" data-open="${w.id}" aria-haspopup="dialog">
            <span class="art">${pic(w.id, w.alt, r === 0 && i < 2)}${LOOPS.has(w.id) ? `<video data-loop="${v(`assets/loop/${w.id}.mp4`)}" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>` : ""}</span>
            <strong class="card-t">${w.t}</strong><span class="card-d">${ar(w.d)}</span></button></li>`;
const rows = ROWS.map((r, k) => `      <section class="row" id="${r.id}" aria-labelledby="${r.id}-h">
        <header class="row-h"><h2 class="h2" id="${r.id}-h">${r.h}</h2><span class="n" aria-label="${ar(r.works.length)} أعمال">${ar(r.works.length)}</span>
          <span class="arrows"><button class="rnd" type="button" data-go="-1" aria-label="السابق في ${r.h}"><svg><use href="#i-prev"/></svg></button><button class="rnd" type="button" data-go="1" aria-label="التالي في ${r.h}"><svg><use href="#i-next"/></svg></button></span></header>
        <ul class="rail" data-rail>
${r.works.map((w, i) => card(w, k, i)).join("\n")}
        </ul>
      </section>`).join("\n");
const index = ROWS.map((r) => `<li><a href="#${r.id}" data-spy="${r.id}">${r.h}<span class="n">${ar(r.works.length)}</span></a></li>`).join("");
const clients = CLIENTS.map(([f, w, h, n]) => `<li><img src="${v("assets/" + f)}" width="${w}" height="${h}" alt="${n}" decoding="async"></li>`).join("");
const services = SERVICES.map((s) => `          <li><a class="svc" data-wa data-msg="السلام عليكم، أبي أسأل عن ${s.h}" href="#contact"><span class="art">${pic(s.art, "")}</span><h3 class="card-t">${s.h}</h3><ul>${s.li.map((x) => `<li>${x}</li>`).join("")}</ul></a></li>`).join("\n");
// what the popup needs, without the pictures' version marks doubled: one flat list in page order
const media = (m) => m.film ? { f: v(m.film), m: v(m.film.replace(/\.mp4$/, "-m.mp4")), p: v(m.poster), w: m.w, h: m.h, ...(m.sound ? { s: 1 } : {}) } : { i: v(m.src), w: m.w, h: m.h };
const works = ROWS.flatMap((r) => r.works.map((w, i) => ({ id: w.id, t: w.t, d: ar(w.d), r: r.h, k: `${ar(i + 1)} من ${ar(r.works.length)}`, ask: `السلام عليكم، ${r.ask} ${w.t}`, did: w.did.map(ar), ...(w.href ? { href: w.href } : {}), ...(w.music ? { music: w.music } : {}), a: w.alt, media: w.media.map(media) })));
let out = read("src/shell.html");
for (const [k, val] of Object.entries({ SPRITE: read("src/sprite.svg").trim(), ROWS: rows, INDEX: index, CLIENTS: clients, SERVICES: services, CUES: read("assets/reel/cues.json").trim(), WORKS: JSON.stringify(works).replace(/</g, "\\u003c") })) { if (!out.includes(`<!--${k}-->`)) throw new Error("no slot for " + k); out = out.replaceAll(`<!--${k}-->`, () => val); }
out = out.replace(/(["\s])((?:assets\/(?!fonts)[^"?,\s]+\.\w+|styles\.css|app\.js|hero\.js|config\.js))(?=["\s])/g, (_, q, f) => q + v(f));
fs.writeFileSync(path.join(root, "index.html"), out);
console.log("index.html", (out.length / 1024).toFixed(1), "KB,", works.length, "works", missing.length ? "\nMISSING " + [...new Set(missing)].join("\nMISSING ") : "");
