// Page content. The order here is the order on the page. After a change: node src/build.mjs
// t name · d the line under it · did what the work holds (chips in the popup) · art assets/card/<art>.webp · loop assets/loop/<loop>.mp4 · ask what the popup button asks for
const W = "assets/work/";
const film = (d, w, h, o = {}) => ({ film: W + d, w, h, ...o });                              // <name>.mp4 has a lighter <name>-m.mp4 beside it
const pics = (d, names, w = 1600, h = 900) => names.map((n) => ({ src: W + d + n, w, h }));
const n2 = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i).padStart(2, "0"));

export const ROWS = [
  { id: "films", h: "أفلام", ask: "أبي فيلم مثل", works: [
    { id: "finjan", t: "فنجان زيادة", d: "فيلم ضيافة لنزل، دقيقة ونصف", did: ["قصة أصلية", "كلام مكتوب على الشاشة", "إخراج ومونتاج"], alt: "شايب يصب القهوة في مجلس قديم والسراج مولّع", media: [film("finjan/film.mp4", 1280, 720, { poster: W + "finjan/film-poster.jpg", sound: 1 }), ...pics("finjan/", ["1.webp", "2.webp", "3.webp"], 1280, 720)], music: "Felicity" },
    { id: "daraj", t: "الدرج", d: "فيلم للصيادلة المتحدون، دقيقتين وثلث", did: ["رسوم متحركة", "قصة أصلية", "إخراج ومونتاج"], alt: "صيدلانية تركض وملفها في يدها على خلفية برتقالية", media: [film("daraj/film.mp4", 1280, 720, { poster: W + "daraj/film-poster.jpg", sound: 1 }), ...pics("daraj/", ["1.webp", "2.webp", "3.webp"], 1280, 720)], music: "Chasing Daylight" },
    { id: "string", t: "امسك الخيط", d: "فيلم أنمي قصير، دقيقة ونصف", did: ["شخصيات أصلية", "رسوم أنمي", "إخراج ومونتاج"], alt: "ولد وبنت يركضون في المرج وراء طيارة ورقية", media: [film("string/film.mp4", 1280, 720, { poster: W + "string/film-poster.jpg", sound: 1 }), ...pics("string/", ["1.webp", "2.webp", "3.webp"], 1280, 720)] },
    { id: "story", t: "القصة", d: "قصة متحركة بالكولاج، 68 ثانية", did: ["رسومات كولاج", "إخراج وحركة"], alt: "كولاج عين محفورة فوق درج حجري وشمس برتقالية", media: [film("cinematic-story/story.mp4", 1280, 720, { poster: W + "cinematic-story/story-poster.webp", sound: 1 }), ...pics("cinematic-story/", ["art-access.webp", "art-ai.webp"], 1600, 1067)] },
    { id: "upc-film", t: "فيلم الصيادلة", d: "تعريف بالهوية الجديدة، 26 ثانية", did: ["تحريك النقوش", "تحريك الشعار"], alt: "نقوش الصيادلة المتحدون الهندسية ونخلتهم", media: [film("upc-film/film.mp4", 1920, 1080, { poster: W + "upc-film/film-poster.webp" }), ...pics("upc-film/", ["1.webp", "2.webp", "3.webp"], 1280, 720)] },
    { id: "jamal-teaser", t: "تيزر جمال", d: "إعلان ملابس كتان، نص دقيقة", did: ["طولي للسوشال", "حركة وكتابة"], alt: "رجل بملابس كتان واسم جمال خلفه", media: [film("jamal-teaser/film.mp4", 1080, 1920, { poster: W + "jamal-teaser/film-poster.webp" })] } ] },
  { id: "screens", h: "شاشات معارض", ask: "أبي شاشة معرض مثل", works: [
    { id: "wall", t: "من الطين إلى المستقبل", d: "جدار عريض بنقش سعودي يتحرك", did: ["بعرض شاشتين", "مشهد مجسم", "يتكرر بدون قطع"], alt: "جدار شاشة عريض بنقش طيني ومكتوب عليه من الطين إلى المستقبل", media: [film("wall/film.mp4", 1920, 540, { poster: W + "wall/film-poster.jpg" })] },
    { id: "water", t: "شاشة الماء", d: "ماء حي يكتب اسم الرياض", did: ["نسخة عريضة ونسخة طولية", "ضوء وموج مجسم", "يتكرر بدون قطع"], alt: "شاشة طولية فيها ماء والضوء يكتب كلمة الرياض", media: [film("water-tall/film.mp4", 720, 1280, { poster: W + "water-tall/film-poster.jpg" }), film("water/film.mp4", 1280, 720, { poster: W + "water/film-poster.jpg" })] },
    { id: "abunayyan", t: "أبونيان", d: "فيلم شاشة بوث لقطاع الطاقة", did: ["45 ثانية", "بمقاس شاشة البوث", "بالإنجليزي"], alt: "شاشة بوث زرقاء عليها رسم هندسي أبيض لمعدات أبونيان", media: [{ film: W + "abunayyan-film.mp4", w: 864, h: 1080, poster: W + "abunayyan-film-poster.jpg" }] },
    { id: "kidana", t: "كدانة", d: "فيلم طولي عن مراوح المشاعر", did: ["90 ثانية", "رسم وحركة", "شاشة طولية"], alt: "شاشة طولية عليها حاجّان تحت مروحة رذاذ في المشاعر", media: [{ film: W + "kidana-breeze-film.mp4", w: 720, h: 1280, poster: W + "kidana-breeze-film-poster.jpg" }] } ] },
  { id: "identity", h: "هويات", ask: "أبي هوية مثل", works: [
    { id: "nuzul", t: "نزل", d: "هوية علامة ضيافة", did: ["شعار عربي وإنجليزي", "ألوان ونقوش", "18 أيقونة", "مطبوعات وأدوات الضيوف"], alt: "ثلاث بطاقات أبواب بهوية نزل", media: [...pics("nuzul/", ["cover.webp"], 1600, 1000), ...pics("nuzul/", [2, 3, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => `nuzul-${String(n).padStart(2, "0")}.webp`))] },
    { id: "upc", t: "الصيادلة المتحدون", d: "هوية كاملة لشركة صيدلة", did: ["شعار ورمز", "5 ألوان", "نقوش", "ملصقات ولوحات"], alt: "ملصق الصيادلة المتحدون بنخلة هندسية", media: pics("upc/", ["11", ...n2(1, 10)].map((n) => `upc-${n}.webp`)) },
    { id: "ali", t: "علي على الدراجة", d: "هوية حساب دراجات", did: ["رمز وتوقيع", "ألوان", "قوالب منشورات", "تطبيقات"], alt: "قارورة ماء دراج عليها رمز علي على الدراجة", media: pics("ali/", ["01", "03", "04", "06", "11", "12"].map((n) => n + ".webp")) },
    { id: "seha", t: "صحة ودواء", d: "تطوير هوية صيدلية بلغتين", did: ["شعار بلغتين", "ألوان", "لوحات الصيدلية", "ملصقات التغليف"], alt: "لوحة مجسمة بحرف شعار صحة ودواء الأخضر", media: pics("seha-wa-dawa/", ["007", "001", "008", "011", "022"].map((n) => `p${n}.webp`)) } ] },
  { id: "web", h: "مواقع", ask: "أبي موقع مثل", works: [
    { id: "jamal-site", t: "جمال", d: "موقع ملابس بمشاهد مجسمة", did: ["بالعربي والإنجليزي", "قطعة تدور مع التمرير", "قائمة انتظار"], href: "sites/jamal/", alt: "موقع جمال على جوال مجسم", media: [film("jamal/site-scroll.mp4", 1440, 900, { poster: W + "jamal/site-scroll-poster.webp" }), ...pics("jamal/", ["site-desk-2.webp", "site-desk-lookbook.webp", "site-desk-4.webp", "site-mob.webp"], 1600, 1000)] },
    { id: "brivelle", t: "بريڤيل", d: "نموذج لمنصة شركات التصميم", did: ["صفحة تعريف", "نموذج يتجرّب", "بالعربي والإنجليزي"], href: "sites/brivelle/", alt: "منصة بريڤيل على جوالين", media: pics("brivelle/", ["site-hero.jpg", "site-2.webp", "site-3.webp"], 1600, 1000) },
    { id: "llm-explainer", t: "رحلة الأمر", d: "شرح تفاعلي للذكاء الاصطناعي", did: ["6 مراحل", "مشاهد تدور بالسحب"], alt: "شاشتان من تجربة رحلة الأمر", media: pics("llm-explainer/", ["1.webp", "2.webp", "3.webp"], 1600, 1000) },
    { id: "atheer-site", t: "أثير", d: "موقع معرض أعمال", did: ["رسومات خاصة", "بطاقات للمجالات", "أعمال مختارة"], alt: "موقع أثير على جوال مجسم", media: pics("atheer/", ["1.webp", "2.webp"], 1601, 1000) } ] },
  { id: "decks", h: "عروض", ask: "أبي عرض مثل", works: [
    { id: "37-deck", t: "ثيرتي سيفن", d: "عرض تعريفي لشركة فعاليات", did: ["15 شريحة", "كولاج صور خاص", "جاهز للإرسال والعرض"], alt: "ثلاث شرائح من عرض ثيرتي سيفن وأمامها غلاف فعاليات", media: pics("37deck/", ["01", "02", "03", "04", "05", "06", "08", "10", "11", "12", "13"].map((n) => n + ".jpg")) },
    { id: "galaxy", t: "من الصاروخ للمجرة", d: "عرض حي على المنصة ومعه فيلم", did: ["عرض حي", "فيلم دقيقتين", "بالإنجليزي"], alt: "ثلاث شرائح من عرض الصاروخ والمجرة", media: [film("galaxy/film.mp4", 1280, 720, { poster: W + "galaxy/film-poster.jpg" }), ...pics("galaxy/", ["02", ...n2(4, 10)].map((n) => `p${n}.jpg`))] },
    { id: "dimora-guide", t: "دليل ديمورا", d: "دليل الضيف على الجوال", did: ["طولي للجوال", "واي فاي ومواقع بضغطة", "بهوية الشقة"], alt: "ثلاث صفحات من دليل ضيوف ديمورا", media: pics("dimora-guide/", ["01", "07", "12", "06", "10", "11", "14"].map((n) => n + ".jpg"), 1080, 1920) } ] },
];
export const CLIENTS = [
  ["logos/nuzul.png", 160, 60, "نزل"], ["logos/upc.png", 276, 60, "الصيادلة المتحدون"], ["clients/abunayyan.webp", 399, 132, "أبونيان القابضة"], ["clients/37.webp", 258, 132, "ثيرتي سيفن"],
  ["logos/jamal.png", 246, 60, "جمال"], ["clients/ali.webp", 801, 132, "علي على الدراجة"], ["clients/seha.webp", 408, 132, "صحة ودواء"], ["logos/brivelle.png", 279, 60, "بريڤيل"],
];
// the studio's own four groups
export const SERVICES = [
  { h: "عروض وشاشات", art: "easel", li: ["عروض تقديمية", "ملفات تعريفية للشركات", "شاشات معارض وبوثات", "موشن قرافيكس"] },
  { h: "إبداع وإعلام", art: "clapper", li: ["أفلام وفيديو كليب", "محتوى وإعلانات", "أفلام وثائقية", "أنيميشن وموشن"] },
  { h: "علامات ومنتجات", art: "fan", li: ["مطاعم ومشروبات", "أزياء وملابس", "تصميم منتج", "تحريك المنتج"] },
  { h: "رقمي", art: "digital", li: ["هويات بصرية وتصميم", "مواقع", "تطبيقات"] },
];
