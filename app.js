// Links, galleries, the moving cards and the opened work. The first screen lives in hero.js.
(function () {
  "use strict";
  var S = window.SITE || {}, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var works = JSON.parse($("#works").textContent), at = {}; works.forEach(function (w, i) { at[w.id] = i; });
  var wide = matchMedia("(min-width: 1024px)"), calm = matchMedia("(prefers-reduced-motion: reduce)"), save = !!(navigator.connection && navigator.connection.saveData);
  var wa = function (t) { return "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(t || S.whatsappMessage || ""); };

  // ---------- links from config.js ----------
  var out = function (a, url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; };
  $$("[data-wa]").forEach(function (a) { out(a, wa(a.dataset.msg)); });
  $$("[data-cal]").forEach(function (a) { if (S.calendar) out(a, S.calendar); else a.hidden = true; });
  $$("[data-mail]").forEach(function (a) { if (S.email) { a.href = "mailto:" + S.email; a.textContent = S.email; } else a.hidden = true; });
  $$("[data-ig]").forEach(function (a) { if (S.instagram) out(a, "https://www.instagram.com/" + S.instagram + "/"); else a.hidden = true; });

  // ---------- top bar, floating button, side index ----------
  var bar = $("[data-bar]"), dock = $("[data-dock]"), stage = $("[data-stage]"), run = $("[data-run]"), spy = $$("[data-spy]"), tick = 0;
  function onScroll() {
    tick = 0; bar.classList.toggle("on", scrollY > run.offsetHeight * 0.16);
    if (wide.matches) { var mid = innerHeight * 0.4, cur = ""; spy.forEach(function (a) { var r = document.getElementById(a.dataset.spy).getBoundingClientRect(); if (r.top < mid && r.bottom > 0) cur = a.dataset.spy; }); spy.forEach(function (a) { var on = a.dataset.spy === cur; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }
    loops();
  }
  addEventListener("scroll", function () { if (!tick) tick = requestAnimationFrame(onScroll); }, { passive: true });
  // the contact card has its own WhatsApp button: the floating one stays until that button reaches its place, and on a laptop the side card's pair rests meanwhile
  var side = $(".side-a"), own = $(".contact [data-wa]");
  new IntersectionObserver(function (e) { var on = e[0].isIntersecting || e[0].boundingClientRect.top < 0; dock.classList.toggle("off", on); side.classList.toggle("off", on); }, { rootMargin: "0px 0px -76px 0px" }).observe(own);

  // ---------- the caption of the first screen ----------
  var nowBtn = $("[data-cap]"), nowT = $("[data-cap-t]"), nowD = $("[data-cap-d]"), nowId = "";
  stage.addEventListener("nowplaying", function (e) { var w = works[at[e.detail]]; if (!w) return; nowId = w.id; nowT.textContent = w.t; nowD.textContent = w.d; nowBtn.setAttribute("aria-label", "شوف " + w.t); });
  stage.addEventListener("stagefull", function (e) { nowBtn.tabIndex = e.detail ? 0 : -1; });
  stage.addEventListener("openwork", function (e) { if (e.detail in at) open(e.detail); });
  var tap = null;                                                                               // the film changes every second or so: a tap opens the one that was named when the finger came down
  nowBtn.addEventListener("pointerdown", function (e) { tap = { id: nowId, x: e.clientX, y: e.clientY }; });
  nowBtn.addEventListener("pointermove", function (e) { if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) >= 8) tap.id = ""; });
  nowBtn.addEventListener("pointercancel", function () { tap = null; });
  nowBtn.addEventListener("click", function (e) { var id = e.detail && tap ? tap.id : nowId; tap = null; if (id) open(id); });

  // ---------- galleries ----------
  var rtl = -1;                                                                                 // the page runs right to left: forward is a negative scroll
  $$("[data-rail]").forEach(function (rail) {
    var btns = $$("[data-go]", rail.parentNode), t = 0;
    function state() { t = 0; var x = Math.abs(rail.scrollLeft), max = rail.scrollWidth - rail.clientWidth; btns[0].disabled = x < 4; btns[1].disabled = x > max - 4; btns[0].parentNode.style.visibility = max < 8 ? "hidden" : ""; loops(); }
    btns.forEach(function (b) { b.addEventListener("click", function () { rail.scrollBy({ left: rtl * b.dataset.go * (rail.clientWidth + 16), behavior: calm.matches ? "auto" : "smooth" }); }); });
    rail.addEventListener("scroll", function () { if (!t) t = requestAnimationFrame(state); }, { passive: true });
    new ResizeObserver(state).observe(rail);
  });

  // ---------- cards that move: one at a time. The first whole card of the row in the middle of the screen, or on a laptop the one under the mouse or the focus ----------
  var vids = $$("video[data-loop]"), rowsWith = $$(".row").filter(function (r) { return $("video[data-loop]", r); }), playing = [], hot = null, hotT = 0;
  function loops() {
    if (calm.matches || save) return;
    var H = innerHeight, W = innerWidth, best = null, bd = H * 0.42, want = [];
    if (!sheet.open && !document.hidden) {
      rowsWith.forEach(function (r) { var a = r.querySelector(".art").getBoundingClientRect(), d = Math.abs((a.top + a.bottom) / 2 - H * 0.5); if (d < bd) { bd = d; best = r; } });
      if (best) $$("video[data-loop]", best).forEach(function (v) { var a = v.parentNode.getBoundingClientRect(); var seen = Math.min(a.right, W) - Math.max(a.left, wide.matches ? best.getBoundingClientRect().left : 0); if (seen > a.width * 0.72) want.push(v); });
      want = hot ? [hot] : want.slice(0, 1);
    }
    playing.forEach(function (v) { if (want.indexOf(v) < 0) { v.pause(); v.classList.remove("on"); } });
    want.forEach(function (v) { if (playing.indexOf(v) >= 0 && !v.paused) return; if (!v.src) v.src = v.dataset.loop; var q = v.play(); if (q) q.then(function () { v.classList.add("on"); }, function () {}); });
    playing = want;
  }
  vids.forEach(function (v) { v.addEventListener("canplay", loops); });                          // Safari says no to play() before it has read the film
  document.addEventListener("visibilitychange", loops);
  function heat(v) { clearTimeout(hotT); hotT = setTimeout(function () { if (hot !== v) { hot = v; loops(); } }, v ? 250 : 0); }
  vids.forEach(function (v) {
    var b = v.closest("button");
    b.addEventListener("pointerenter", function (e) { if (wide.matches && e.pointerType === "mouse") heat(v); }); b.addEventListener("pointerleave", function () { heat(null); });
    b.addEventListener("focus", function () { if (wide.matches && b.matches(":focus-visible")) heat(v); }); b.addEventListener("blur", function () { heat(null); });
  });

  // ---------- the opened work ----------
  var sheet = $("[data-sheet]"), box = $("[data-sheet-w]"), scr = $("[data-scroll]"), first = $("[data-first]"), more = $("[data-more]"), cur = -1, from = null, pushed = false;
  function el(tag, attrs) { var n = document.createElement(tag); for (var k in attrs) if (attrs[k] !== undefined) n[k] = attrs[k]; return n; }
  function media(w, m, i) {
    var n, b = el("div", { className: m.i ? "pic" : "film" }); b.style.setProperty("--ar", (m.w / m.h).toFixed(4));
    if (m.i) {
      n = el("img", { src: m.i, width: m.w, height: m.h, alt: w.t + "، صورة", decoding: "async", loading: i > 1 ? "lazy" : "eager" }); b.appendChild(n);
      if (m.w > m.h && !wide.matches) zoomable(b, n);
      return b;
    }
    n = el("video", { controls: true, playsInline: true, preload: i ? "none" : "auto", poster: m.p, width: m.w, height: m.h, loop: !m.s, muted: true, src: wide.matches && !save ? m.f : m.m });
    n.setAttribute("muted", ""); n.setAttribute("aria-label", w.a); n.setAttribute("controlslist", "nodownload"); b.appendChild(n);
    if (m.s) {                                                                                  // it starts silent: the sound is one clear press away, from the beginning
      var s = el("button", { type: "button", className: "btn main snd" }); s.innerHTML = '<svg aria-hidden="true"><use href="#i-sound"/></svg>شغّل الصوت'; b.appendChild(s);
      s.addEventListener("click", function () { n.muted = false; n.currentTime = 0; n.play(); n.focus({ preventScroll: true }); });
      n.addEventListener("volumechange", function () { s.hidden = !n.muted; });
    }
    outOf.observe(n); return b;
  }
  // a film that leaves the sheet rests; it comes back by itself only when it is silent
  var outOf = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (!e.isIntersecting) { if (!v.paused) { v.pause(); v.rest = v.muted; } } else if (v.rest) { v.rest = false; var q = v.play(); if (q) q.catch(function () {}); } }); }, { root: scr });
  // the words of a slide cannot be read at the width of a phone: a tap makes it larger where the finger is, and it scrolls sideways; another tap brings it back
  function zoomable(b, n) {
    b.classList.add("can"); b.tabIndex = 0; b.setAttribute("role", "button"); b.setAttribute("aria-label", "كبّر الصورة"); b.insertAdjacentHTML("beforeend", '<span class="rnd" aria-hidden="true"><svg><use href="#i-zoom"/></svg></span>');
    function flip(x, y) { var r = b.getBoundingClientRect(), fx = (b.scrollLeft + x - r.left) / n.offsetWidth, fy = (y - r.top) / r.height, on = b.classList.toggle("big"); b.setAttribute("aria-label", on ? "صغّر الصورة" : "كبّر الصورة"); b.scrollLeft = on ? fx * n.offsetWidth - b.clientWidth / 2 : 0; scr.scrollTop += fy * (b.offsetHeight - r.height); }
    b.addEventListener("click", function (e) { flip(e.clientX, e.clientY); });
    b.addEventListener("keydown", function (e) { if (e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); var r = b.getBoundingClientRect(); flip(r.right, r.top); });
  }
  function fill(i) {
    var w = works[i], nx = works[(i + 1) % works.length]; cur = i;
    $$("video", sheet).forEach(function (v) { v.pause(); v.removeAttribute("src"); v.load(); });
    $("[data-sheet-k]").textContent = w.r + "، " + w.k; $("#sheet-t").textContent = w.t; $("[data-sheet-d]").textContent = w.d;
    var did = $("[data-did]"); did.textContent = ""; w.did.forEach(function (t) { did.appendChild(el("li", { textContent: t })); });
    var v = $("[data-visit]"); v.hidden = !w.href; if (w.href) v.href = w.href; else v.removeAttribute("href");
    var c = $("[data-credit]"); c.textContent = ""; c.hidden = !w.music; if (w.music) { c.append("Music: “" + w.music + "” by "); c.append(el("a", { href: "https://www.scottbuckley.com.au", target: "_blank", rel: "noopener", textContent: "Scott Buckley" })); c.append(", CC BY 4.0"); }
    $("[data-ask]").href = wa(w.ask);
    first.textContent = more.textContent = ""; first.appendChild(media(w, w.media[0], 0)); w.media.slice(1).forEach(function (m, k) { more.appendChild(media(w, m, k + 1)); });
    var next = $(".next"); $(".card-t", next).textContent = nx.t; $("img", next).src = "assets/card/" + nx.id + "-s.webp"; next.setAttribute("aria-label", "العمل اللي بعده، " + nx.t);
    scr.scrollTop = 0;
    var f = first.querySelector("video"); if (f && !calm.matches) { var q = f.play(); if (q) q.catch(function () { /* the browser wants a tap: the controls are there */ }); }
  }
  function open(id, quiet) {
    if (!(id in at)) return; var fresh = !sheet.open; if (fresh) from = document.activeElement;
    if (fresh) { sheet.classList.remove("out"); box.style.transform = ""; sheet.showModal(); document.documentElement.style.overflow = "hidden"; stage.dispatchEvent(new CustomEvent("hold", { detail: true })); }
    fill(at[id]); loops();
    if (!quiet) { if (fresh) { history.pushState({ w: id }, "", "#" + "w-" + id); pushed = true; } else history.replaceState({ w: id }, "", "#" + "w-" + id); }
    $("#sheet-t").focus({ preventScroll: true });
  }
  function shut() {
    if (!sheet.open || sheet.classList.contains("out")) return; sheet.classList.add("out"); box.style.transform = "";
    setTimeout(function () { sheet.close(); sheet.classList.remove("out"); $$("video", sheet).forEach(function (v) { v.pause(); v.removeAttribute("src"); v.load(); }); first.textContent = more.textContent = ""; document.documentElement.style.overflow = ""; stage.dispatchEvent(new CustomEvent("hold", { detail: false })); if (from && from.focus) from.focus({ preventScroll: true }); loops(); }, calm.matches ? 0 : 280);
  }
  // the phone's own back gesture closes the work; the close button walks the same road
  function close() { if (pushed) { pushed = false; history.back(); } else { history.replaceState(null, "", location.pathname + location.search); shut(); } }
  addEventListener("popstate", function () { var m = /^#w-(.+)$/.exec(location.hash); if (m && m[1] in at) { pushed = true; open(m[1], true); } else { pushed = false; shut(); } });
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-open]"); if (b) open(b.dataset.open); });
  $("[data-close]").addEventListener("click", close);
  sheet.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
  sheet.addEventListener("click", function (e) { if (e.target === sheet) close(); });
  $$("[data-step]").forEach(function (b) { b.addEventListener("click", function () { open(works[(cur + +b.dataset.step + works.length) % works.length].id); }); });
  sheet.addEventListener("keydown", function (e) { if (e.target.tagName === "VIDEO" || e.target.closest(".big")) return; if (e.key === "ArrowLeft") $("[data-step='1']").click(); else if (e.key === "ArrowRight") $("[data-step='-1']").click(); });
  // pull the header down to close
  var grab = $("[data-grab]"), y0 = null, dy = 0;
  grab.addEventListener("pointerdown", function (e) { if (wide.matches || e.target.closest("button")) return; y0 = e.clientY; dy = 0; grab.setPointerCapture(e.pointerId); box.style.transition = "none"; box.style.animation = "none"; });
  grab.addEventListener("pointermove", function (e) { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); box.style.transform = "translateY(" + dy + "px)"; });
  function drop() { if (y0 === null) return; y0 = null; box.style.transition = ""; if (dy > 90) close(); else { box.style.transition = "transform .3s cubic-bezier(.22,.8,.2,1)"; box.style.transform = ""; } }
  grab.addEventListener("pointerup", drop); grab.addEventListener("pointercancel", drop);
  // a link that points at one work opens it
  var m = /^#w-(.+)$/.exec(location.hash); if (m && m[1] in at) { history.replaceState(null, "", location.pathname + location.search); open(m[1]); }
  onScroll();
})();
