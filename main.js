(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const {whatsapp, email, calendar} = window.SITE;
  const works = window.WORKS;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const light = () => matchMedia("(max-width: 1023px)").matches || navigator.connection?.saveData;
  let en = new URLSearchParams(location.search).get("lang") === "en";
  const tr = pair => pair[Number(en)];
  const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
  const projects = [
    {id:"37-film", name:["ثيرتي سيفن", "Thirty Seven"], type:"film", clip:"37event-film"},
    {id:"jamal", name:["جمال", "Jamal"], type:"web"},
    {id:"albalad", name:["البلد الأمين", "Al Balad Al Ameen"], type:"booth", clip:"albalad"},
    {id:"seha", name:["صحة ودواء", "Seha wa Dawa"], type:"brand"},
    {id:"ai-course", name:["دورة الذكاء الاصطناعي", "AI course"], type:"deck"},
    {id:"kidana-nasma", name:["كدانة — النسمة", "Kidana — The Breeze"], type:"film", clip:"kidana-nasma-highlight", pos:"50% 29%"},
    {id:"kidana-breeze", name:["كدانة — خلف النسمة", "Kidana — Behind the Breeze"], type:"film", clip:"kidana-breeze", pos:"50% 23%"},
    {id:"37-deck", name:["ثيرتي سيفن", "Thirty Seven"], type:"deck"},
    {id:"dimora-site", name:["ديمورا ريزيدنس", "Dimora Residence"], type:"web"},
    {id:"dimora-guide", name:["ديمورا — دليل الضيف", "Dimora — Guest guide"], type:"guide", pos:"50% 0%"},
    {id:"story", name:["قصة تحريرية", "An editorial story"], type:"story", clip:"story"},
    {id:"abunayyan", name:["أبونيان", "Abunayyan"], type:"booth", clip:"abunayyan", pos:"50% 38%"},
    {id:"atheer", name:["أثير الزهراني", "Atheer Alzahrani"], type:"web"},
    {id:"galaxy", name:["من الصاروخ إلى المجرّة", "From Rocket to Galaxy"], type:"story", clip:"galaxy"}
  ];
  const types = {
    film:  {category:"film", label:["فيلم هوية", "Brand film"], offer:"We turn your brand story into a short motion film for social feeds or large screens."},
    booth: {category:"film", label:["موشن لشاشات المعارض", "Exhibition motion graphics"], offer:"We plan and produce a film to fit the exact dimensions of your exhibition screen."},
    web:   {category:"digital", label:["تصميم وتطوير موقع", "Web design & development"], offer:"We design and build mobile-first websites around your brand, with Arabic typography and layouts."},
    brand: {category:"brand", label:["هوية بصرية", "Visual identity"], offer:"We develop a complete identity, from your logo and typography to tone of voice and applications."},
    deck:  {category:"deck", label:["عرض تقديمي", "Presentation design"], offer:"We shape your material into a branded presentation for the stage or your next client meeting."},
    guide: {category:"deck", label:["كتيّب رقمي", "Digital guide"], offer:"We design digital guides that are easy to read on a phone and ready for print."},
    story: {category:"deck", label:["عرض تقديمي متحرك", "Animated presentation"], offer:"We bring your presentation to life with a narrative and motion designed for a live audience."}
  };
  const services = [
    {title:["الهويات والعلامات التجارية", "Brand identity"],
      desc:["نطوّر الشعار والألوان والخطوط ونبرة الكتابة، ونطبّق الهوية على المنتجات والعبوات والمواد التسويقية.",
        "We develop your logo, colour palette, typography and voice, then apply them to products, packaging and campaigns."]},
    {title:["الأفلام والموشن", "Film & motion"],
      desc:["نكتب الفكرة والسيناريو وننتج أفلام الهوية والإعلانات والأفلام الوثائقية، ونحرّك المنتجات ومحتوى المنصات.",
        "We write and produce brand films, ads and documentaries, and animate products and social content."]},
    {title:["العروض وشاشات المعارض", "Presentations & exhibitions"],
      desc:["نرتّب محتوى شركتك في عروض وملفات تعريفية، ونصمّم أفلامًا بمقاسات شاشات جناحك في المعرض.",
        "We turn company information into pitch decks and profiles, and create films sized for your exhibition stand."]},
    {title:["المواقع والتجارب الرقمية", "Digital experiences"],
      desc:["نصمّم واجهات المواقع والتطبيقات ونطوّر مواقع تراعي تجربة القراءة والتصفّح بالعربية على الجوال والكمبيوتر.",
        "We design websites and app interfaces, and build responsive websites with Arabic reading and navigation in mind."]}
  ];

  function linkInquiry(container, subject, message) {
    container.querySelector(".wa").href = "https://wa.me/" + whatsapp + "?text=" + encodeURIComponent(message);
    container.querySelector(".email").href = "mailto:" + email + "?subject=" + encodeURIComponent(subject)
      + "&body=" + encodeURIComponent(message);
  }
  function renderServices() {
    const list = $(".services");
    const expanded = [...list.children].map(el => el.open);
    list.replaceChildren();
    services.forEach((item, i) => {
      const title = tr(item.title);
      const row = document.createElement("details");
      row.open = !!expanded[i];
      row.innerHTML = '<summary><small dir="ltr">0' + (i+1) + '</small><span></span></summary><div class="detail"><p></p></div>';
      row.querySelector("summary span").textContent = title;
      row.querySelector("p").textContent = tr(item.desc);
      const actions = $(".viewer .actions").cloneNode(true);
      actions.querySelector(".visit").remove();
      linkInquiry(actions, title, en ? "Hello Athar, I'd like a quote for " + title + "." : "السلام عليكم، أود طلب عرض سعر لخدمة " + title + ".");
      row.querySelector(".detail").append(actions);
      list.append(row);
    });
  }

  // Only load a silent film preview when a visitor points to it. Full films
  // and the rest of each deck are loaded in the viewer, one item at a time.
  const grid = $(".grid"), more = $(".more");
  let category = "all", expanded = false;
  const limit = 6;
  function clipPath(p) { return "assets/v/" + p.clip + (light() ? "-m.mp4" : ".mp4"); }
  function card(p) {
    const el = document.createElement("button");
    el.className = "project";
    el.dataset.id = p.id;
    el.setAttribute("aria-haspopup", "dialog");
    el.innerHTML = '<span class="cover"><img loading="lazy" alt=""></span><span class="caption"><span><strong></strong><small></small></span><svg class="out" aria-hidden="true"><use href="#out"/></svg></span>';
    const cover = el.querySelector(".cover");
    const first = works[p.id].media[0];
    cover.querySelector("img").src = p.clip ? "assets/v/" + p.clip + ".jpg" : first.src;
    if (p.pos) cover.style.setProperty("--pos", p.pos);
    if (p.clip) {
      cover.insertAdjacentHTML("beforeend",'<span class="circle">' + icon("play") + '</span>');
      el.onpointerenter = e => {
        if (e.pointerType !== "mouse" || reduce.matches || navigator.connection?.saveData || viewer.open) return;
        const video = document.createElement("video");
        video.muted = video.playsInline = true;
        video.setAttribute("aria-hidden", "true");
        video.src = clipPath(p);
        cover.insertBefore(video, cover.lastChild);
        video.play().catch(() => video.remove());
      };
      el.onpointerleave = () => cover.querySelector("video")?.remove();
    }
    el.querySelector("strong").textContent = tr(p.name);
    el.querySelector("small").textContent = tr(types[p.type].label);
    el.onclick = () => openViewer(p);
    return el;
  }
  function filterWork(focusFirst = false) {
    const matching = projects.filter(p => category === "all" || types[p.type].category === category);
    $$(".filters button").forEach(b => b.setAttribute("aria-pressed", b.dataset.category === category));
    $(".section-head sup").textContent = String(matching.length).padStart(2, "0");
    more.hidden = matching.length <= limit;
    more.setAttribute("aria-expanded", expanded);
    more.querySelector("span").textContent = expanded ? tr(["عرض أقل", "Show less"]) : tr(["عرض كل الأعمال", "View all projects"]);
    grid.replaceChildren(...(expanded ? matching : matching.slice(0,limit)).map(card));
    if (focusFirst) {
      const target = expanded ? grid.children[limit] : $(".filters button[aria-pressed=true]");
      target.focus({preventScroll:true});
      target.scrollIntoView({block:"start"});
    }
  }
  $$(".filters button").forEach(b => b.onclick = () => {
    category = b.dataset.category;
    expanded = false;
    filterWork();
  });
  more.onclick = () => { expanded = !expanded; filterWork(true); };

  const viewer = $("dialog"), stage = $(".stage"), prev = $(".prev"), next = $(".next");
  const reel = projects.filter(p => p.clip);
  let slides, current, isReel, opener, startX;
  function clearStage() {
    const film = stage.querySelector("video");
    if (film) {
      film.onended = null;
      film.pause();
      film.removeAttribute("src");
      film.load();
    }
    stage.replaceChildren();
  }
  function showSlide(index) {
    if (index < 0 || index >= slides.length) return;
    clearStage();
    current = index;
    const {project, media} = slides[index];
    const full = works[project.id], type = types[project.type];
    const title = tr(project.name), label = tr(type.label);
    $("#viewer-title").textContent = title;
    $(".type").textContent = (isReel ? tr(["مختارات الاستوديو · ", "Showreel · "]) : "") + label;
    $(".offer").textContent = en ? type.offer : full.offer;
    $(".visit").hidden = !full.href;
    if (full.href) $(".visit").href = full.href;
    linkInquiry(viewer, title + " — " + label, en
      ? "Hello Athar, I saw “" + title + "” (" + label + ") and would like a quote for a similar project."
      : "السلام عليكم، شفت «" + title + "» (" + label + ") في موقعكم وأود طلب عرض سعر لمشروع مشابه.");
    $(".controls").hidden = slides.length === 1;
    $(".count").textContent = (index+1) + " / " + slides.length;
    prev.disabled = !index;
    next.disabled = index === slides.length - 1;
    stage.classList.toggle("portrait", media.h > media.w);
    if (media.kind === "film") {
      const film = document.createElement("video");
      film.controls = film.playsInline = true;
      film.muted = isReel || media.silent;
      film.poster = isReel ? "assets/v/" + project.clip + ".jpg" : media.poster;
      film.src = isReel ? clipPath(project) : light() ? media.light : media.src;
      film.setAttribute("aria-label", title);
      if (isReel && !next.disabled) film.onended = () => showSlide(index+1);
      stage.append(film);
      if (isReel || !reduce.matches) film.play().catch(() => {});
    } else {
      const img = new Image();
      img.alt = (!en && media.alt) || title + " — " + $(".count").textContent;
      img.src = media.src;
      stage.append(img);
    }
  }
  function openViewer(project) {
    if (viewer.open) return;
    grid.querySelectorAll("video").forEach(v => v.remove());
    opener = document.activeElement;
    isReel = !project;
    slides = isReel ? reel.map(p => ({project:p, media:works[p.id].media[0]}))
      : works[project.id].media.map(media => ({project, media}));
    viewer.showModal();
    viewer.scrollTop = 0;
    showSlide(0);
    history.pushState({atharViewer:true},"");
  }
  $(".reel").onclick = () => openViewer(null);
  $(".close").onclick = () => viewer.close();
  prev.onclick = () => showSlide(current-1);
  next.onclick = () => showSlide(current+1);
  viewer.addEventListener("keydown", e => {
    if (e.target.tagName === "VIDEO" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      showSlide(current + ((e.key === "ArrowRight") === en ? 1 : -1));
    }
  });
  stage.addEventListener("touchstart", e => {startX = e.touches[0].clientX;}, {passive:true});
  stage.addEventListener("touchend", e => {
    const diff = startX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 55 && e.target.tagName !== "VIDEO") showSlide(current + (en ? 1 : -1) * Math.sign(diff));
  });
  viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
  viewer.addEventListener("close", () => {
    clearStage();
    if (history.state?.atharViewer) history.back();
    opener?.focus({preventScroll:true});
  });
  window.addEventListener("popstate", () => { if (viewer.open) viewer.close(); });

  const menu = $(".menu"), nav = $("nav");
  function setMenu(open) {
    nav.classList.toggle("open",open);
    menu.setAttribute("aria-expanded",open);
  }
  menu.onclick = () => setMenu(!nav.classList.contains("open"));
  document.addEventListener("click", e => { if (!menu.contains(e.target)) setMenu(false); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); }
  });
  const language = $(".lang");
  const headings = $$("[data-en]").map(el => [el,[el.textContent,el.dataset.en]]);
  const labels = $$("[data-label]").map(el => [el,[el.getAttribute("aria-label"),el.dataset.label]]);
  const titles = [document.title, "Athar Studio — Creative marketing, design & motion in Riyadh"];
  function translate() {
    document.documentElement.lang = en ? "en" : "ar";
    document.documentElement.dir = en ? "ltr" : "rtl";
    document.title = tr(titles);
    headings.forEach(([el, values]) => el.textContent = tr(values));
    labels.forEach(([el, values]) => el.setAttribute("aria-label", tr(values)));
    language.lang = en ? "ar" : "en";
    language.setAttribute("aria-label", en ? "العربية" : "English");
    language.querySelector("span").textContent = en ? "عربي" : "EN";
    linkInquiry($("#contact"), tr(["مشروع جديد", "New project"]),
      tr(["السلام عليكم، أود التحدث معكم عن مشروع جديد.", "Hello Athar, I'd like to discuss a new project."]));
    renderServices();
    filterWork();
  }
  language.onclick = () => {
    en = !en;
    const url = new URL(location.href);
    if (en) url.searchParams.set("lang","en");
    else url.searchParams.delete("lang");
    history.replaceState(history.state, "", url);
    translate();
  };
  $("#contact bdi").textContent = email;
  $(".phone").href = "tel:+" + whatsapp;
  $(".phone").textContent = "+" + whatsapp.replace(/^(966)(\d{2})(\d{3})(\d{4})$/, "$1 $2 $3 $4");
  if (calendar) { $(".calendar").hidden = false; $(".calendar").href = calendar; }
  const time = new Intl.DateTimeFormat("en-GB", {timeZone:"Asia/Riyadh",hour:"2-digit",minute:"2-digit"});
  function localTime() { $(".local time").textContent = time.format(new Date()); }
  localTime();
  setInterval(localTime, 15000);
  translate();
})();
