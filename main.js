(function () {
  "use strict";
  var S = window.SITE || {};
  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduceMotion = motion.matches;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var en = document.documentElement.lang === "en";
  var cards = Array.from(document.querySelectorAll(".wc"));
  var language = document.querySelector(".lang");
  if (en) {
    document.querySelectorAll("[data-en]").forEach(function (el) { el.textContent = el.dataset.en; });
    document.querySelectorAll("[data-en-label]").forEach(function (el) { el.setAttribute("aria-label", el.dataset.enLabel); });
    document.querySelectorAll("[data-en-fig]").forEach(function (el) { el.dataset.label = el.dataset.enFig; });
    document.querySelectorAll(".service-items li + li").forEach(function (el) { el.remove(); });
    language.href = "?lang=ar";
    language.lang = language.hreflang = "ar";
    language.lastChild.textContent = " عربي";
    language.setAttribute("aria-label", "العربية");
    cards.forEach(function (card) {
      var title = card.querySelector(".pill").textContent;
      card.querySelector(".wc-open").setAttribute("aria-label", "View " + title);
      var img = card.querySelector("img.media");
      if (img) img.alt = title;
    });
  }
  function inquiry(name) {
    if (!name) return en ? "Hello Athar, I'd like to discuss a new project." : S.whatsappMessage;
    return en ? "Hello Athar, I'd like a quote for " + name + "." : "السلام عليكم، أود طلب عرض سعر لخدمة " + name + ".";
  }
  function emailUrl(subject, message) {
    return "mailto:" + S.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(message);
  }
  document.querySelectorAll("[data-call]").forEach(function (el) { el.href = "tel:+" + S.whatsapp; });
  document.querySelectorAll(".sv").forEach(function (service) {
    var name = service.querySelector("h3").textContent;
    var link = service.querySelector("[data-wa]");
    link.dataset.msg = inquiry(name);
    if (en) link.setAttribute("aria-label", "Request a quote for " + name);
  });

  /* ---- config → page ---- */
  document.querySelectorAll("[data-cfg]").forEach(function (el) {
    var v = S[el.dataset.cfg];
    if (v) el.textContent = v;
  });
  var waBase = "https://wa.me/" + (S.whatsapp || "");
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    var msg = a.dataset.msg || inquiry() || "";
    a.href = waBase + "?text=" + encodeURIComponent(msg);
    a.target = "_blank";
    a.rel = "noopener";
  });
  document.querySelectorAll("[data-cal]").forEach(function (a) {
    if (!S.calendar) { a.hidden = true; return; }
    a.href = S.calendar; a.target = "_blank"; a.rel = "noopener";
  });
  document.querySelectorAll("[data-mail]").forEach(function (a) {
    if (S.email) { a.href = emailUrl(en ? "New project" : "مشروع جديد", inquiry()); return; }
    var row = a.closest("[data-mail-row]");
    (row || a).hidden = true;
  });

  // Each service opens a subset of the same project wall, in the same order.
  var wall = document.querySelector(".wall");
  var filters = Array.from(document.querySelectorAll("[data-filter]"));
  function filterWork(group) {
    var shown = cards.filter(function (card) {
      card.hidden = group !== "all" && group !== card.dataset.group;
      card.classList.remove("is-last");
      return !card.hidden;
    });
    wall.classList.toggle("filtered", group !== "all");
    if (shown.length % 2) shown[shown.length - 1].classList.add("is-last");
    filters.forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.filter === group));
    });
    document.querySelector("[data-results]").textContent = en ?
      shown.length + (shown.length === 1 ? " project" : " projects") : "عدد المشاريع المعروضة " + shown.length.toLocaleString("ar-SA");
  }
  filters.forEach(function (button) {
    button.addEventListener("click", function () { filterWork(button.dataset.filter); });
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
    b.toggleAttribute("data-paused", !playing);
    b.setAttribute("aria-label", en ? (playing ? "Pause preview" : "Play preview") : (playing ? "أوقف الفيديو" : "شغّل الفيديو"));
    b.querySelector("use").setAttribute("href", playing ? "#i-pause" : "#i-play");
  }
  function timeLeft(v) { var b = bursts.get(v); return b ? b.left : BURST; }
  // Keep the first visible film active on a phone. The other cards hold
  // their posters until scrolling changes which preview leads the viewport.
  function leadingFilm() {
    return videos.find(function (v) { return inView.has(v) && !userPaused.has(v); });
  }
  function syncPreviews() {
    var first = phone.matches ? leadingFilm() : null;
    inView.forEach(function (v) {
      if (first && v !== first) v.pause();
      else if (v.paused) play(v, false);
    });
  }
  function play(v, fromUser) {
    if (phone.matches && !fromUser && v !== leadingFilm()) return;
    if (((reduceMotion || saveData || document.hidden) && !fromUser) || (viewing && !fromUser) || userPaused.has(v)) return;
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
    b.timer = setTimeout(function () {
      b.left = b.at = 0;
      v.pause();
      var rest = Number(v.closest(".wc").dataset.rest);
      if (rest > 0 && rest < v.duration) v.currentTime = rest;
    }, Math.max(0, b.left));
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
    if (!phone.matches) play(v, false);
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
      syncPreviews();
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
      syncPreviews();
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
    setToggle(v, false);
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
      if (reduceMotion || saveData || document.hidden || phone.matches || hovered || focused || viewing || !visible) { stop(); return; }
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

  function syncMotion() {
    reduceMotion = motion.matches;
    inView.forEach(function (video) {
      if (reduceMotion || document.hidden) video.pause();
      else play(video, false);
    });
    decks.forEach(function (deck) { deck.sync(); });
  }
  if (motion.addEventListener) motion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);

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
    var vEmail = viewer.querySelector("[data-viewer-email]");
    var vSite = viewer.querySelector("[data-viewer-site]");
    var prevBtn = viewer.querySelector("[data-viewer-prev]");
    var nextBtn = viewer.querySelector("[data-viewer-next]");
    var opener = null, items = [], current = 0, settle = null, rtl = true;
    var pending = null, pendingPos = 0, waited = false;
    var token = 0, backPending = false, pushAfterBack = 0, downOnBackdrop = false;
    var digits = function (n) { return en ? String(n) : String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); };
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
        el.alt = en ? title + ", " + (i + 1) + " of " + total : m.alt || (title + "، " + digits(i + 1) + " من " + digits(total));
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
      if (reel) return;
      current = i;
      var room = scrollRoom(), at = Math.abs(pos === undefined ? strip.scrollLeft : pos);
      var fits = room <= 2;
      var text = digits(i + 1) + "\u200e / \u200e" + digits(items.length);
      if (vCount.textContent !== text) vCount.textContent = text;
      vCount.hidden = items.length < 2 || fits || (!phone.matches && items[i].tagName === "VIDEO");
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
      if (reel) return showClip(clipIndex + step);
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

    var reel = false, clipIndex = 0;
    var clips = cards.filter(function (card) { return card.querySelector("[data-video]"); });
    var englishOffer = {
      film: "We produce short brand films for social channels and large screens.",
      booth: "We design motion graphics to fit your exhibition screens, from storyboard to final film.",
      brand: "We create a logo, colours, typography and a guide for using your brand across print and digital.",
      web: "We design and build a mobile-first website in your brand’s visual style.",
      slides: "We turn your material into a branded presentation for a meeting or a live audience.",
      story: "We turn your presentation into a story with animation timed to your talk.",
      guide: "We design a guide your guests can read on a phone or take away in print."
    };
    function describe(card) {
      var work = WORKS[card.dataset.id];
      var title = card.querySelector(".pill").textContent.trim();
      var badge = card.querySelector(".type");
      vTitle.textContent = title;
      vType.replaceChildren();
      if (reel) vType.textContent = (en ? "Reel " : "مختارات ") + digits(clipIndex + 1) + " / " + digits(clips.length);
      else Array.from(badge.childNodes).forEach(function (n) { vType.appendChild(n.cloneNode(true)); });
      var kind = card.dataset.group;
      if (["albalad", "abunayyan"].includes(card.dataset.id)) kind = "booth";
      if (["story", "galaxy"].includes(card.dataset.id)) kind = "story";
      if (card.dataset.id === "dimora-guide") kind = "guide";
      vOffer.textContent = en ? englishOffer[kind] : work.offer;
      var message = en ? "Hello Athar, I saw “" + title + "” on your site. Could I get a quote for something similar?" :
        "السلام عليكم، شفت «" + title + "» في موقعكم، وأرغب في عرض سعر لعمل مشابه.";
      vWa.href = waBase + "?text=" + encodeURIComponent(message);
      vEmail.hidden = !S.email;
      if (S.email) vEmail.href = emailUrl(title, message);
      vSite.hidden = !work.href;
      if (work.href) vSite.href = work.href;
      return title;
    }

    // Reuse one player and load one short clip at a time, including on phones.
    function showClip(i) {
      if (i < 0 || i >= clips.length || !reel || !viewer.open) return;
      clipIndex = i;
      var source = clips[i].querySelector("[data-video]");
      var player = items[0];
      player.setAttribute("aria-label", describe(clips[i]));
      viewer.classList.toggle("portrait-clip", ["abunayyan","kidana-nasma","kidana-breeze"].includes(clips[i].dataset.id));
      player.poster = source.poster;
      player.src = source.querySelectorAll("source")[wantsLightFilms() ? 0 : 1].src;
      player.muted = true;
      player.onended = function () { if (i + 1 < clips.length) showClip(i + 1); };
      prevBtn.hidden = nextBtn.hidden = false;
      vCount.hidden = true;
      setDisabled(prevBtn, !i, nextBtn);
      setDisabled(nextBtn, i === clips.length - 1, prevBtn);
      player.play().catch(function () {});
    }
    function open(card, button, isReel) {
      var work = WORKS[card.dataset.id];
      if (viewer.open || !work) return;
      var light = wantsLightFilms();
      opener = button;
      viewing = true;
      videos.forEach(function (v) { v.pause(); });
      decks.forEach(function (d) { d.sync(); });
      reel = !!isReel;
      clipIndex = 0;
      viewer.classList.toggle("is-reel", reel);
      var title = describe(card);
      var tall = work.media.every(function (m) { return m.w < m.h; });
      viewer.classList.toggle("is-tall", tall);
      viewer.classList.toggle("is-single", !reel && work.media.length === 1);
      items = reel ? [document.createElement("video")] : work.media.map(function (m, i) { return itemFor(m, i, work.media.length, title, light); });
      if (reel) {
        items[0].controls = items[0].playsInline = true;
        items[0].className = "viewer-item";
      }
      items.forEach(function (el) { strip.appendChild(el); });
      pending = null;
      viewer.showModal();
      rtl = getComputedStyle(strip).direction === "rtl";
      viewer.scrollTop = strip.scrollLeft = 0;
      setCurrent(0);
      token += 1;
      if (backPending) pushAfterBack = token;
      else history.pushState({ viewer: token }, "");
      if (reel) showClip(0);
      else if (items[0].tagName === "VIDEO" && !reduceMotion) {
        var p = items[0].play();
        if (p && p.catch) p.catch(function () {});
      }
    }

    document.querySelector("[data-reel]").addEventListener("click", function () { open(clips[0], this, true); });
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
        if (el.tagName === "VIDEO") { el.onended = null; el.pause(); el.removeAttribute("src"); el.load(); }
      });
      items = [];
      strip.textContent = "";
      viewing = false;
      if (history.state && history.state.viewer === token) { backPending = true; history.back(); }
      else if (pushAfterBack === token) pushAfterBack = 0;
      syncPreviews();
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
  var hero = document.querySelector(".hero .cta");
  if (bar && hero && "IntersectionObserver" in window) {
    var past = false, contactVisible = false;
    var contact = document.getElementById("contact");
    function updateBar() {
      var show = past && !contactVisible;
      bar.classList.toggle("show", show);
      bar.setAttribute("aria-hidden", String(!show));
      bar.toggleAttribute("inert", !show);
      bar.querySelectorAll("a").forEach(function (link) { link.tabIndex = show ? 0 : -1; });
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === hero) past = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        if (entry.target === contact) contactVisible = entry.isIntersecting;
      });
      updateBar();
    });
    updateBar();
    observer.observe(hero);
    observer.observe(contact);
  }
})();
