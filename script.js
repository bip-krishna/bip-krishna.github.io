const $ = (selector) => document.querySelector(selector);
const theme = $(".theme-toggle");
theme.setAttribute("aria-pressed", String(document.documentElement.dataset.theme === "dark"));
theme.onclick = () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  theme.setAttribute("aria-pressed", String(dark));
  try {
    localStorage.setItem("theme", document.documentElement.dataset.theme);
  } catch {}
};
const localTime = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});
function updateClock() {
  $("#clock").textContent = localTime.format(new Date()) + " IST";
}
updateClock();
setInterval(updateClock, 15000);

if ($("#projects")) {
  const face = $(".face"),
    mascot = $(".mascot");
  const motion = matchMedia("(prefers-reduced-motion:no-preference) and (pointer:fine)");
  document.addEventListener("pointermove", (e) => {
    if (!motion.matches) return;
    const rect = mascot.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    const x = e.clientX - rect.left - rect.width * 0.37,
      y = e.clientY - rect.top - rect.height * 0.42;
    const d = Math.max(100, Math.hypot(x, y));
    face.style.transform = "translate(" + (12 * x) / d + "px," + (9 * y) / d + "px)";
  });
  document.documentElement.onpointerleave = () => (face.style.transform = "");
  const shortcuts = $("nav"),
    slot = $(".shortcut-slot"),
    projects = $("#projects");
  const projectLink = shortcuts.querySelector('a[href="#projects"]');
  function placeShortcuts() {
    const rect = projects.getBoundingClientRect();
    // Allow for the scroll padding above Projects and small scroll reversals.
    const bottom = slot.getBoundingClientRect().bottom;
    const threshold = shortcuts.classList.contains("rail") ? 18 : 6;
    shortcuts.classList.toggle("rail", bottom <= threshold);
    const active = rect.top < innerHeight * 0.33 && rect.bottom > innerHeight * 0.33;
    if (active !== projectLink.hasAttribute("aria-current")) {
      if (active) projectLink.setAttribute("aria-current", "location");
      else projectLink.removeAttribute("aria-current");
    }
  }
  addEventListener("scroll", placeShortcuts, { passive: true });
  addEventListener("resize", placeShortcuts);
  new ResizeObserver(placeShortcuts).observe(document.body);
  placeShortcuts();
  $("#resume").onclick = () => $("#resume-modal").showModal();
}
