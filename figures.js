// Popup-on-phones strip fit (kept from the original figures.js). The line figures are replaced by glass.js.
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
