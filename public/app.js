const el = (id) => document.getElementById(id);
el("themeSelect").value = mode;
el("themeSelect").onchange = (e) => {
  mode = e.target.value;
  paint();
  try {
    localStorage.setItem("3bot-theme", mode);
  } catch {}
};
document.querySelector("[data-year]").textContent = new Date().getFullYear();
const menu = el("menuToggle"),
  nav = el("mainNav");
function toggle(open) {
  nav.classList.toggle("show", open);
  menu.setAttribute("aria-expanded", open);
  menu.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
  if (open) nav.querySelector("a").focus();
}
menu.onclick = () => toggle(!nav.classList.contains("show"));
nav.onclick = () => toggle(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("show")) {
    toggle(false);
    menu.focus();
  }
});
const form = el("filters");
if (form) {
  const cards = [...document.querySelectorAll("[data-app]")];
  const categories = [...form.querySelectorAll("[data-category-value]")];
  for (const button of categories) button.onclick = () => {
    el("category").value = button.dataset.categoryValue;
    filter();
  };
  const normalize = (s) =>
    s.toLowerCase().replace(/[أإآ]/g, "ا").replace(/[ً-ْـ]/g, "").trim();
  function filter() {
    const features = new FormData(form).getAll("feature"),
      category = el("category").value;
    let n = 0;
    for (const card of cards) {
      const d = card.dataset;
      card.hidden = !(
        normalize(d.search).includes(normalize(el("search").value)) &&
        (!category || category === d.category) &&
        features.every((f) => d[f] === "true")
      );
      if (!card.hidden) n++;
    }
    for(const button of categories) button.setAttribute("aria-pressed",button.dataset.categoryValue===category);
    el("resultCount").textContent = n;
    el("emptyResults").hidden = n !== 0;
  }
  form.oninput = filter;
  document.addEventListener("keydown",e=>{if(e.key==="Escape") form.querySelector(".feature-pop")?.removeAttribute("open");});
  form.onsubmit = (e) => e.preventDefault();
  form.onreset = () => queueMicrotask(filter);
  el("resetFilters").onclick = () => {
    form.reset();
    el("search").focus();
  };
  addEventListener("pageshow", filter);
}
addEventListener("scroll", () => (el("backTop").hidden = scrollY < 450));
el("backTop").onclick = () => {
  scrollTo(0, 0);
  el("main").focus({ preventScroll: true });
};
const dlg = el("galleryDialog"),
  shots = [...document.querySelectorAll("[data-gallery]")];
let current = 0,
  startX;
function show(i) {
  current = (i + shots.length) % shots.length;
  const d = shots[current].dataset;
  el("galleryImage").src = d.gallery;
  el("galleryImage").alt = el("galleryCaption").textContent = d.alt;
  if (!dlg.open) dlg.showModal();
}
shots.forEach((b, i) => (b.onclick = () => show(i)));
el("galleryClose").onclick = () => dlg.close();
el("galleryPrev").onclick = () => show(current - 1);
el("galleryNext").onclick = () => show(current + 1);
dlg.onkeydown = (e) => {
  if (e.key === "ArrowRight") show(current - 1);
  if (e.key === "ArrowLeft") show(current + 1);
};
dlg.ontouchstart = (e) => (startX = e.touches[0].clientX);
dlg.ontouchend = (e) => {
  const dx = e.changedTouches[0].clientX - startX;
  if (Math.abs(dx) > 50) show(current + Math.sign(dx));
};
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
