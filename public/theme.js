const preference = matchMedia("(prefers-color-scheme: dark)");
let mode = "auto";
try {
  mode = localStorage.getItem("3bot-theme") || mode;
} catch {}
if (!["auto", "light", "dark"].includes(mode)) mode = "auto";
function paint() {
  const dark = mode === "dark" || (mode === "auto" && preference.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector("[name=theme-color]").content = dark
    ? "#07112E"
    : "#F5F7FF";
}
paint();
preference.addEventListener("change", paint);
