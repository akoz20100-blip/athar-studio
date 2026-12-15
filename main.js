(function () {
  "use strict";
  var S = window.SITE || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- config → page ---- */
  document.querySelectorAll("[data-cfg]").forEach(function (el) {
    var v = S[el.dataset.cfg];
    if (v) el.textContent = v;
  });
  var waBase = "https://wa.me/" + (S.whatsapp || "");
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    var msg = a.dataset.msg || S.whatsappMessage || "";
    a.href = waBase + "?text=" + encodeURIComponent(msg);
    a.target = "_blank";
    a.rel = "noopener";
  });
  document.querySelectorAll("[data-cal]").forEach(function (a) {
    if (!S.calendar) { a.hidden = true; return; }
    a.href = S.calendar; a.target = "_blank"; a.rel = "noopener";
  });
  document.querySelectorAll("[data-mail]").forEach(function (a) {
    if (S.email) { a.href = "mailto:" + S.email; var t = a.querySelector("[data-cfg-email]"); if (t) t.textContent = S.email; return; }
    var row = a.closest("[data-mail-row]");
    (row || a).hidden = true;
  });

  /* Headline entrance */
  document.querySelectorAll("[data-words]").forEach(function (h) {
    var words = h.textContent.trim().split(/\s+/);
    h.setAttribute("aria-label", h.textContent.trim());
    h.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true" style="--i:' + i + '">' + w + "</span>";
    }).join(" ");
  });

  /* Videos play only while visible; explicit playback remains available with reduced motion.
     On phones (under 768px) the cards carry no pause button, so a card film plays for at most five seconds
     each time it comes into view and then rests on its frame; motion that stops within five seconds needs no control. */
  var videos = [].slice.call(document.querySelectorAll("[data-video]"));
  var userPaused = new WeakSet();
  var userPlayed = new WeakSet();
  var inView = new Set();
  var viewing = false;
  var phone = window.matchMedia("(max-width: 767px)");
  var BURST = 5000;
  var bursts = new Map();
  function setToggle(v, playing) {
    var b = v.parentElement.querySelector("[data-toggle]");
    if (!b) return;
    b.setAttribute("aria-label", playing ? "أوقف الفيديو" : "شغّل الفيديو");
    b.querySelector("use").setAttribute("href", playing ? "#i-pause" : "#i-play");
  }
  function timeLeft(v) { var b = bursts.get(v); return b ? b.left : BURST; }
  function play(v, fromUser) {
    if ((reduceMotion && !fromUser) || (viewing && !fromUser) || userPaused.has(v)) return;
    if (phone.matches && !fromUser && timeLeft(v) <= 50) return;
    if (fromUser) userPlayed.add(v);
    if (v.preload === "none") v.preload = "auto";
    var p = v.play();
    if (p && p.catch) p.catch(function () { setToggle(v, false); });
  }
  /* The five seconds are spent only while the film is actually playing. */
  function burstHold(v) {
    var b = bursts.get(v);
    if (!b || !b.at) return;
    b.left -= performance.now() - b.at;
    b.at = 0;
    clearTimeout(b.timer);
  }
  function burstStart(v) {
    if (!phone.matches || userPlayed.has(v)) return;
    burstHold(v);
    var b = bursts.get(v) || { left: BURST, at: 0, timer: null };
    b.at = performance.now();
    b.timer = setTimeout(function () { v.pause(); }, Math.max(0, b.left));
    bursts.set(v, b);
  }
  function burstReset(v) {
    var b = bursts.get(v);
    if (b) clearTimeout(b.timer);
    bursts.delete(v);
  }
  function enter(v) {
    if (inView.has(v)) return;
    inView.add(v);
    play(v, false);
  }
  function leave(v) {
    inView.delete(v);
    v.pause();
    burstReset(v);
    userPlayed.delete(v);
  }
  if ("IntersectionObserver" in window) {
    /* Laptops and tablets start a film just before it scrolls in; phones wait until half of the card is on screen. */
    var near = new IntersectionObserver(function (entries) {
      if (phone.matches) return;
      entries.forEach(function (e) { if (e.isIntersecting) enter(e.target); else leave(e.target); });
    }, { rootMargin: "120px 0px", threshold: 0.15 });
    var half = new IntersectionObserver(function (entries) {
      if (!phone.matches) return;
      entries.forEach(function (e) {
        if (e.isIntersecting && e.intersectionRatio >= 0.49) enter(e.target);
        else if (inView.has(e.target)) leave(e.target);
      });
    }, { threshold: [0, 0.5] });
    videos.forEach(function (v) { near.observe(v); half.observe(v); });
    /* Crossing 768px (a rotated phone, a resized window) re-reads what is on screen under the new rules. */
    var onMode = function () {
      inView.forEach(function (v) { v.pause(); });
      inView.clear();
      videos.forEach(function (v) { burstReset(v); userPlayed.delete(v); });
      var h = window.innerHeight;
      videos.forEach(function (v) {
        var r = v.getBoundingClientRect();
        if (!r.height) return;
        var top = phone.matches ? 0 : -120, bottom = phone.matches ? h : h + 120;
        var share = Math.max(0, Math.min(r.bottom, bottom) - Math.max(r.top, top)) / r.height;
        if (share >= (phone.matches ? 0.5 : 0.15)) enter(v);
      });
      decks.forEach(function (d) { d.mode(); });
    };
    if (phone.addEventListener) phone.addEventListener("change", onMode);
    else if (phone.addListener) phone.addListener(onMode);
  }
  videos.forEach(function (v) {
    v.addEventListener("play", function () { setToggle(v, true); });
    v.addEventListener("playing", function () { burstStart(v); });
    v.addEventListener("pause", function () { setToggle(v, false); burstHold(v); });
    var b = v.parentElement.querySelector("[data-toggle]");
    if (b) b.addEventListener("click", function () {
      if (v.paused) { userPaused.delete(v); play(v, true); } else { userPaused.add(v); v.pause(); }
    });
    if (reduceMotion) setToggle(v, false);
  });

  /* Slide decks turn on their own while visible; the whole set opens in the viewer.
     A resting mouse, keyboard focus inside the card, or an open popup holds the current slide.
     On phones a deck stays on its first page, and its later pages load only in the popup. */
  var decks = [];
  document.querySelectorAll("[data-deck]").forEach(function (d) {
    var track = d.querySelector(".deck-track");
    var slides = [].slice.call(track.children);
    var n = slides.length, k = 0, timer = null;
    var hovered = false, focused = false, visible = false;
    var card = d.closest(".wc") || d;
    var dots = d.querySelector(".dots");
    dots.innerHTML = new Array(n + 1).join("<i></i>");
    var dotEls = [].slice.call(dots.children);
    /* Slides after the first may carry data-src; each one loads just before its turn. */
    function load(j) {
      var im = slides[(j + n) % n];
      if (im && im.dataset.src && !im.getAttribute("src")) im.src = im.dataset.src;
    }
    function go(i) {
      k = (i + n) % n;
      load(k);
      track.style.transform = "translateX(" + (-k * 100) + "%)";
      dotEls.forEach(function (x, j) { x.classList.toggle("on", j === k); });
    }
    function tick() { go(k + 1); load(k + 1); }
    function stop() { clearInterval(timer); timer = null; }
    function sync() {
      if (reduceMotion || phone.matches || hovered || focused || viewing || !visible) { stop(); return; }
      if (timer) return;
      load(k + 1);
      timer = setInterval(tick, 3200);
    }
    card.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hovered = true; sync(); } });
    card.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { hovered = false; sync(); } });
    card.addEventListener("focusin", function (e) {
      var keyboard = true;
      try { keyboard = e.target.matches(":focus-visible"); } catch (err) { keyboard = true; }
      focused = keyboard;
      sync();
    });
    card.addEventListener("focusout", function (e) {
      if (card.contains(e.relatedTarget)) return;
      focused = false;
      sync();
    });
    go(0);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        var e = es[es.length - 1];
        visible = e.isIntersecting && e.intersectionRatio >= 0.39;
        sync();
      }, { threshold: 0.4 }).observe(d);
    }
    decks.push({
      sync: sync,
      mode: function () { if (phone.matches) { stop(); go(0); } else sync(); }
    });
  });

  /* Work popup: a light window over the page with the whole work (film with sound, every slide or page),
     what kind of work it is, and one line on what we can make for the visitor, with a ready WhatsApp message. */
  var viewer = document.querySelector("[data-viewer]");
  var WORKS = window.WORKS || {};
  if (viewer && viewer.showModal) {
    var vTitle = viewer.querySelector("[data-viewer-title]");
    var vType = viewer.querySelector("[data-viewer-type]");
    var strip = viewer.querySelector("[data-viewer-strip]");
    var vCount = viewer.querySelector("[data-viewer-count]");
    var vOffer = viewer.querySelector("[data-viewer-offer]");
    var vWa = viewer.querySelector("[data-viewer-wa]");
    var vSite = viewer.querySelector("[data-viewer-site]");
    var prevBtn = viewer.querySelector("[data-viewer-prev]");
    var nextBtn = viewer.querySelector("[data-viewer-next]");
    var opener = null, items = [], current = 0, settle = null, rtl = true;
    var pending = null, pendingPos = 0, waited = false;
    var token = 0, backPending = false, pushAfterBack = 0, downOnBackdrop = false;
    var arabicDigits = function (n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
    /* Phones and tablets get the lighter copy of each film (name-m.mp4); so does a visitor who asked to save data.
       Decided each time the popup opens, so a rotated or resized window gets the right copy. */
    function wantsLightFilms() {
      return window.matchMedia("(max-width: 1023px)").matches || !!(navigator.connection && navigator.connection.saveData);
    }

    function itemFor(m, i, total, title, light) {
      var el;
      if (m.kind === "film") {
        el = document.createElement("video");
        el.controls = true;
        el.playsInline = true;
        el.preload = i === 0 ? "auto" : "none";
        el.poster = m.poster;
        el.muted = !!m.silent;
        el.src = light && m.light ? m.light : m.src;
        el.setAttribute("aria-label", title);
      } else {
        el = document.createElement("img");
        el.src = m.src;
        el.alt = m.alt || (title + "، " + arabicDigits(i + 1) + " من " + arabicDigits(total));
        el.width = m.w;
        el.height = m.h;
        el.loading = i < 2 ? "eager" : "lazy";
        el.decoding = "async";
      }
      el.className = "viewer-item";
      el.style.setProperty("--r", m.w + " / " + m.h);
      el.style.setProperty("--rn", String(m.w / m.h));
      return el;
    }

    /* Strip geometry. The strip snaps items to its centre, so every step centres an item;
       items that can never reach the centre (near either edge) are reached by the edge itself. */
    function scrollRoom() { return strip.scrollWidth - strip.clientWidth; }
    function atStart() { return Math.abs(strip.scrollLeft) <= 2; }
    function atEnd() { return Math.abs(strip.scrollLeft) >= scrollRoom() - 2; }
    function clampPos(x) {
      var room = scrollRoom();
      return rtl ? Math.min(0, Math.max(-room, x)) : Math.max(0, Math.min(room, x));
    }
    function centerShift(el) {
      var box = strip.getBoundingClientRect(), r = el.getBoundingClientRect();
      return (r.left + r.width / 2) - (box.left + box.width / 2);
    }
    function shown(el) {
      var box = strip.getBoundingClientRect(), r = el.getBoundingClientRect();
      var w = Math.max(0, Math.min(r.right, box.right) - Math.max(r.left, box.left));
      return r.width ? w / r.width : 0;
    }
    /* Current item: the first at the start edge, the last at the far edge, otherwise the one nearest the centre. */
    function nearest() {
      if (scrollRoom() <= 2 || atStart()) return 0;
      if (atEnd()) return items.length - 1;
      var best = 0, gap = Infinity;
      items.forEach(function (el, j) {
        var g = Math.abs(centerShift(el));
        if (g < gap) { gap = g; best = j; }
      });
      return best;
    }
    function setDisabled(btn, off, other) {
      if (off && document.activeElement === btn) {
        if (!other.disabled && !other.hidden) other.focus({ preventScroll: true });
        else strip.focus({ preventScroll: true });
      }
      btn.disabled = off;
    }
    /* pos: the scroll position to judge the edges by; a step passes where its scroll is heading. */
    function setCurrent(i, pos) {
      current = i;
      var room = scrollRoom(), at = Math.abs(pos === undefined ? strip.scrollLeft : pos);
      var fits = room <= 2;
      var text = arabicDigits(i + 1) + " / " + arabicDigits(items.length);
      if (vCount.textContent !== text) vCount.textContent = text;
      vCount.hidden = items.length < 2 || fits || items[i].tagName === "VIDEO";
      prevBtn.hidden = nextBtn.hidden = items.length < 2 || fits;
      setDisabled(prevBtn, at <= 2, nextBtn);
      setDisabled(nextBtn, at >= room - 2, prevBtn);
      items.forEach(function (el) {
        if (el.tagName === "VIDEO" && !el.paused && shown(el) < 0.5) el.pause();
      });
    }
    /* One step centres the next item whose centring actually moves the strip.
       A press during a running scroll continues from where that scroll is heading. */
    function go(step) {
      var from = pending !== null ? pending : current;
      var base = pending !== null ? pendingPos : strip.scrollLeft;
      for (var t = from + step; t >= 0 && t < items.length; t += step) {
        var want = clampPos(strip.scrollLeft + centerShift(items[t]));
        if (Math.abs(want - base) > 2) {
          waited = false;
          pending = t;
          pendingPos = want;
          strip.scrollTo({ left: want, behavior: reduceMotion ? "auto" : "smooth" });
          var a = Math.abs(want);
          setCurrent(a <= 2 ? 0 : a >= scrollRoom() - 2 ? items.length - 1 : t, want);
          return;
        }
      }
    }
    /* After the strip goes quiet: if a step's scroll has not reached its target yet, give it one more short wait. */
    function refresh() {
      if (pending !== null && !waited && Math.abs(strip.scrollLeft - pendingPos) > 2) {
        waited = true;
        settle = setTimeout(refresh, 250);
        return;
      }
      waited = false;
      pending = null;
      if (viewer.open && items.length) setCurrent(nearest());
    }
    strip.addEventListener("scroll", function () {
      clearTimeout(settle);
      settle = setTimeout(refresh, 90);
    }, { passive: true });
    window.addEventListener("resize", function () {
      clearTimeout(settle);
      settle = setTimeout(refresh, 120);
    });

    function open(card, button) {
      var work = WORKS[card.dataset.id];
      if (viewer.open || !work) return;
      var pill = card.querySelector(".pill");
      var badge = card.querySelector(".type");
      var title = pill ? pill.textContent.trim() : (button.getAttribute("aria-label") || "").replace(/^اعرض\s*/, "");
      var light = wantsLightFilms();
      opener = button;
      viewing = true;
      videos.forEach(function (v) { v.pause(); });
      decks.forEach(function (d) { d.sync(); });
      vTitle.textContent = title;
      vType.textContent = "";
      vType.hidden = !badge;
      if (badge) [].forEach.call(badge.childNodes, function (n) { vType.appendChild(n.cloneNode(true)); });
      vOffer.textContent = work.offer;
      vWa.href = waBase + "?text=" + encodeURIComponent("السلام عليكم، شفت «" + title + "» في موقعكم، وأبي شي مشابه.");
      vSite.hidden = !work.href;
      if (work.href) vSite.href = work.href;
      var tall = work.media.every(function (m) { return m.w < m.h; });
      viewer.classList.toggle("is-tall", tall);
      viewer.classList.toggle("is-single", work.media.length === 1);
      items = work.media.map(function (m, i) { return itemFor(m, i, work.media.length, title, light); });
      items.forEach(function (el) { strip.appendChild(el); });
      pending = null;
      viewer.showModal();
      rtl = getComputedStyle(strip).direction === "rtl";
      strip.scrollLeft = 0;
      setCurrent(0);
      token += 1;
      if (backPending) pushAfterBack = token;
      else history.pushState({ viewer: token }, "");
      if (items[0].tagName === "VIDEO" && !reduceMotion) {
        var p = items[0].play();
        if (p && p.catch) p.catch(function () {});
      }
    }

    document.querySelectorAll("button.wc-open").forEach(function (b) {
      b.addEventListener("click", function () { open(b.closest("[data-id]"), b); });
    });
    prevBtn.addEventListener("click", function () { go(-1); });
    nextBtn.addEventListener("click", function () { go(1); });
    viewer.addEventListener("keydown", function (e) {
      if (e.target.tagName === "VIDEO" || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); go(rtl ? 1 : -1); }
      if (e.key === "ArrowRight") { e.preventDefault(); go(rtl ? -1 : 1); }
    });
    viewer.querySelector("[data-viewer-close]").addEventListener("click", function () { viewer.close(); });
    /* A click that both starts and ends on the dimmed backdrop closes the popup; a drag out of the window does not. */
    viewer.addEventListener("pointerdown", function (e) { downOnBackdrop = e.target === viewer; });
    viewer.addEventListener("click", function (e) {
      if (e.target === viewer && downOnBackdrop) viewer.close();
      downOnBackdrop = false;
    });
    viewer.addEventListener("close", function () {
      clearTimeout(settle);
      pending = null;
      items.forEach(function (el) {
        if (el.tagName === "VIDEO") { el.pause(); el.removeAttribute("src"); el.load(); }
      });
      items = [];
      strip.textContent = "";
      viewing = false;
      if (history.state && history.state.viewer === token) { backPending = true; history.back(); }
      else if (pushAfterBack === token) pushAfterBack = 0;
      inView.forEach(function (v) { play(v, false); });
      decks.forEach(function (d) { d.sync(); });
      if (opener) opener.focus({ preventScroll: true });
    });
    /* The phone's back button closes the popup instead of leaving the page.
       The back step the popup takes itself on closing is ignored, and a popup opened meanwhile gets its entry then. */
    window.addEventListener("popstate", function () {
      if (backPending) {
        backPending = false;
        if (pushAfterBack) { history.pushState({ viewer: pushAfterBack }, ""); pushAfterBack = 0; }
        return;
      }
      if (viewer.open) viewer.close();
    });
  }

  /* ---- phone: WhatsApp bar once the hero is passed ---- */
  var bar = document.querySelector("[data-wabar]");
  var hero = document.querySelector(".hero .cta") || document.querySelector(".hero");
  if (bar && hero && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      var past = !es[0].isIntersecting && es[0].boundingClientRect.top < 0;
      bar.classList.toggle("show", past);
      bar.setAttribute("aria-hidden", String(!past));
      bar.querySelector("a").tabIndex = past ? 0 : -1;
    }).observe(hero);
  }

  /* ---- sections enter with the diagonal light wipe (CSS .rv/.in, motion-safe only) ---- */
  if ("IntersectionObserver" in window && matchMedia("(prefers-reduced-motion:no-preference)").matches) {
    var rv = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); rv.unobserve(e.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll(".services-block, .contact, .book, .foot").forEach(function (el) {
      el.classList.add("rv"); rv.observe(el);
    });
  }
})();
