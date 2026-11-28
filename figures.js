// Hairline line figures (MIT, @lucasmarkes/hairline 0.5.1, vendored and trimmed to the 8 used here).
// Each figure moves for 5 seconds after it mounts (the hero) or comes into view (the rest), then rests.
// A pointer or a finger on a figure plays it again for 5 seconds. Keyboard focus does the same through the figure's own row:
// tabbing to a service row's link replays that row's figure, the hero's links the hero figure, the «نبدأ؟» links the plug.
// The riffle is itself a tab stop; focused, it hands its cards to the arrow keys (the library's own tour).
// With reduced motion nothing moves on its own.
import * as H from "./assets/vendor/hairline.min.js";

const PLAY_MS = 5000;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const live = new Map();

function rest(item) {
  clearTimeout(item.timer);
  item.timer = 0;
  item.fig.update({ play: false });
}

function play(item) {
  if (!item || reduce.matches) return;
  clearTimeout(item.timer);
  item.fig.update({ play: true });
  item.timer = setTimeout(() => rest(item), PLAY_MS);
}

function mount(el) {
  if (live.has(el)) return live.get(el);
  const make = H[el.dataset.fig];
  if (!make) return null;
  const always = el.dataset.play === "always";
  const fig = make(el, {
    intensity: always ? 0.8 : 0.6,
    label: el.dataset.label,
    theme: "light",
    play: false,
    onRead() {
      if (el.dataset.fig !== "riffle") return;
      const status = el.querySelector("[data-hairline-live]");
      if (!status) return;
      const text = status.textContent;
      if (text === "rest") status.textContent = "بطاقات مرتبة";
      else if (/^\d+$/.test(text)) {
        status.textContent = "البطاقة " + text.replace(/\d/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[digit]);
      }
    },
  });
  const item = { fig, timer: 0 };
  live.set(el, item);
  const again = () => play(item);
  el.addEventListener("pointerenter", again);
  el.addEventListener("focusin", again);
  el.addEventListener("touchstart", again, { passive: true });
  return item;
}

const figs = [...document.querySelectorAll("[data-fig]")];

// Keyboard parity (round-2 R2-F1): only the riffle takes focus itself, so focus on a control in the figure's row replays it.
figs.forEach((el) => {
  const host = el.closest(".sv, .contact, .top");
  if (!host) return;
  host.addEventListener("focusin", (e) => { if (!el.contains(e.target)) play(mount(el)); });
});

// The hero draws at once and plays for 5 seconds; the rest are built only when they come near the screen.
figs.filter((el) => el.dataset.play === "always").forEach((el) => play(mount(el)));
const later = figs.filter((el) => el.dataset.play !== "always");

if ("IntersectionObserver" in window) {
  const build = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      mount(e.target);
      build.unobserve(e.target);
    });
  }, { rootMargin: "300px 0px" });

  // Coming into view plays a figure for 5 seconds; leaving the view stops it.
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const item = mount(e.target);
      if (!item) return;
      if (e.isIntersecting) play(item);
      else rest(item);
    });
  }, { threshold: 0.35 });

  later.forEach((el) => { build.observe(el); seen.observe(el); });
} else {
  later.forEach(mount);
}

// Switching to reduced motion while the page is open stops every figure at once.
if (reduce.addEventListener) reduce.addEventListener("change", () => { if (reduce.matches) live.forEach(rest); });

// ---- Popup on phones (under 768): the stage follows the item in view (round-1 CR4) ----
// Only for a set that mixes landscape and portrait (Jamal). The strip's height becomes the height of the item at the
// centre, blended with its neighbour while a swipe is between them, so the sheet grows and shrinks with the finger and a
// landscape still never sits in a tall grey box. An item fully in view (an edge item that cannot reach the centre) is never
// clipped. Widths and scroll positions are untouched, so main.js's strip geometry is unchanged. Sets with one shape skip it.
const strip = document.querySelector("[data-viewer-strip]");
const phone = window.matchMedia("(max-width: 767px)");
if (strip) {
  let frame = 0;
  const clear = () => {
    strip.classList.remove("is-fit");
    strip.style.removeProperty("height");
  };
  const fit = () => {
    frame = 0;
    const items = [...strip.children];
    if (!phone.matches || items.length < 2) return clear();
    const hs = items.map((el) => el.offsetHeight);
    if (Math.max(...hs) - Math.min(...hs) < 4) return clear();
    const box = strip.getBoundingClientRect();
    const mid = box.left + box.width / 2;
    const at = items.map((el, i) => {
      const r = el.getBoundingClientRect();
      const seen = Math.max(0, Math.min(r.right, box.right) - Math.max(r.left, box.left));
      return { h: hs[i], d: r.left + r.width / 2 - mid, full: r.width > 0 && seen / r.width > 0.95 };
    });
    const before = at.filter((x) => x.d <= 0).sort((a, b) => b.d - a.d)[0];
    const after = at.filter((x) => x.d > 0).sort((a, b) => a.d - b.d)[0];
    let h = before ? before.h : after.h;
    if (before && after) {
      const t = -before.d / (after.d - before.d);
      h = before.h + (after.h - before.h) * t;
    }
    at.forEach((x) => { if (x.full) h = Math.max(h, x.h); });
    const cs = getComputedStyle(strip);
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    strip.classList.add("is-fit");
    strip.style.height = Math.round(h + pad) + "px";
  };
  const later = () => { if (!frame) frame = requestAnimationFrame(fit); };
  strip.addEventListener("scroll", later, { passive: true });
  window.addEventListener("resize", later);
  new MutationObserver(later).observe(strip, { childList: true });
  if (phone.addEventListener) phone.addEventListener("change", later);
}
