// What the work popup shows for each card (matched by data-id), and the one-line service offer under it.
(function () {
  "use strict";
  var W = "assets/work/";
  var pad3 = function (n) { return String(n).padStart(3, "0"); };
  // every film has a lighter phone copy next to it, named <name>-m.mp4; silent films open muted
  var film = function (src, poster, w, h, silent) {
    return { kind: "film", src: src, light: src.replace(/\.mp4$/, "-m.mp4"), poster: poster, w: w, h: h, silent: !!silent };
  };
  var pages = function (dir, names, ext, w, h) {
    return names.map(function (n) { return { kind: "page", src: dir + n + ext, w: w, h: h }; });
  };
  var nums = function (list) { return list.map(function (n) { return "p" + pad3(n); }); };
  var range = function (a, b, step) { var out = []; for (var i = a; i <= b; i += step || 1) out.push(i); return out; };

  var OFFER = {
    booth: "نصمّم فيلم شاشة لبوثك أو معرضك، من الفكرة إلى الملف الجاهز بمقاس شاشتك.",
    brand: "نحوّل قصة علامتك لفيلم موشن قصير، عمودي للسوشال أو أفقي للشاشات.",
    explain: "نشرح نظامك أو منتجك المعقّد بفيلم قصير يفهمه أي أحد من أول مشاهدة.",
    edit: "نمنتج مقاطعك الحوارية: نشيل السكتات، ونضيف كابشن عربي وموشن فوق الكلام.",
    story: "نحوّل عرضك لقصة متحركة بإخراج تحريري يشد الحضور من أول شريحة.",
    deck: "نرتّب محتوى شركتك في عرض تقديمي بهويتك، جاهز للإرسال أو للمنصة.",
    guide: "نصمّم لك دليل أو كتيب رقمي مرتب، يُقرأ بسهولة على الجوال وينطبع بجودة.",
    identity: "نبني هوية علامتك كاملة: الشعار والألوان والخطوط ونبرة الكتابة، مع تطبيقاتها.",
    web: "نبني موقعك بالعربي وبهويتك، سريع ويشتغل على الجوال قبل الكمبيوتر."
  };

  window.WORKS = {
    atheer: {
      offer: OFFER.web, href: "https://atheer-portfolio-puce.vercel.app",
      media: [{ kind: "page", src: "assets/img/atheer-site.jpg", w: 1100, h: 687, alt: "الصفحة الرئيسية لموقع أثير الزهراني" }]
    },
    "dimora-site": {
      offer: OFFER.web, href: "https://automation-projects-separated.vercel.app",
      media: [{ kind: "page", src: "assets/img/dimora-site.jpg", w: 1100, h: 688, alt: "واجهة موقع ديمورا ريزيدنس" }]
    },
    brivelle: {
      offer: OFFER.web, href: "sites/brivelle/",
      media: [
        { kind: "page", src: W + "brivelle/site-hero.jpg", w: 1600, h: 1000, alt: "الصفحة الرئيسية لمنصة بريڤيل" },
        { kind: "page", src: W + "brivelle/site-pricing.jpg", w: 1600, h: 1000, alt: "صفحة الباقات في منصة بريڤيل" }
      ]
    },
    "dimora-guide": { offer: OFFER.guide, media: pages(W + "dimora-guide/", ["01", "02", "06", "07", "09", "10", "11", "12", "14"], ".jpg", 720, 1280) },
    "37-deck": { offer: OFFER.deck, media: pages(W + "37deck/", range(1, 15).map(function (n) { return String(n).padStart(2, "0"); }), ".jpg", 1600, 900) },

    motion: {
      offer: OFFER.brand,
      media: [
        film(W + "upc/motion.mp4", W + "upc/motion-poster.jpg", 1920, 1080),
        film(W + "albalad/v1-film.mp4", W + "albalad/v1-film-poster.webp", 1920, 1066, true),
        film(W + "cinematic-story/story.mp4", W + "cinematic-story/story-poster.webp", 1280, 720),
        film(W + "37event-film.mp4", W + "37event-film-poster.jpg", 1280, 720),
        film(W + "abunayyan-film.mp4", W + "abunayyan-film-poster.jpg", 864, 1080, true),
        film(W + "kidana-nasma-film.mp4", W + "kidana-nasma-film-poster.jpg", 720, 1280, true),
        film(W + "kidana-breeze-film.mp4", W + "kidana-breeze-film-poster.jpg", 720, 1280, true)
      ]
    },
    jamal: {
      offer: OFFER.web, href: "https://akoz20100-blip.github.io/Landing-page-/landing-pages/jamal-v2/",
      media: [
        { kind: "page", src: W + "jamal/site-desk-hero.webp", w: 1600, h: 1000, alt: "واجهة موقع جمال على الكمبيوتر" },
        film(W + "jamal/site-scroll.mp4", W + "jamal/site-scroll-poster.webp", 1440, 900, true),
        { kind: "page", src: W + "jamal/site-mob-hero.webp", w: 780, h: 1688, alt: "واجهة موقع جمال على الجوال" },
        { kind: "page", src: W + "jamal/site-mob-reserve.webp", w: 780, h: 1688, alt: "صفحة الحجز في موقع جمال على الجوال" },
        { kind: "page", src: W + "jamal/site-desk-lookbook.webp", w: 1600, h: 1000, alt: "معرض صور القطعة في موقع جمال" }
      ]
    },

    galaxy: {
      offer: OFFER.story,
      media: [film(W + "galaxy/film.mp4", W + "galaxy/film-poster.jpg", 1280, 720, true)]
        .concat(pages(W + "galaxy/", range(1, 10).map(function (n) { return "p" + String(n).padStart(2, "0"); }), ".jpg", 1600, 900))
    },
    story: {
      offer: OFFER.story,
      media: [film(W + "cinematic-story/story.mp4", W + "cinematic-story/story-poster.webp", 1280, 720)]
        .concat(pages(W + "cinematic-story/", ["art-cover", "art-access", "art-data", "art-ai", "art-design"], ".webp", 1600, 1067))
    },
    seha: {
      offer: OFFER.identity,
      media: pages(W + "seha-wa-dawa/", nums(range(1, 12).concat(range(14, 32, 2))), ".webp", 1600, 900)
        .concat([film(W + "seha-wa-dawa/site-scroll.mp4", W + "seha-wa-dawa/site-scroll-poster.webp", 1440, 900, true)])
    },
    nuzul: {
      offer: OFFER.identity,
      media: pages(W + "nuzul/", range(1, 12).map(function (n) { return "nuzul-" + String(n).padStart(2, "0"); }), ".webp", 1600, 900)
    },
    upc: {
      offer: OFFER.identity,
      media: pages(W + "upc/", range(1, 11).map(function (n) { return "upc-" + String(n).padStart(2, "0"); }), ".webp", 1600, 900)
    },
    "ai-course": {
      offer: OFFER.deck,
      media: pages(W + "ai-course/", ["d1-p001", "d1-p002", "d1-p003", "d1-p017", "d1-p018", "d2-p001", "d2-p002", "d2-p003", "d2-p021", "d2-p023",
        "d3-p001", "d3-p002", "d3-p023", "d4-p001", "d4-p002", "d4-p021", "d5-p001", "d5-p002", "d5-p023"], ".webp", 1600, 900)
    },
  };
})();
