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
  const icons = [...shortcuts.querySelectorAll(".icon")];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  // Measure before and after switching layouts, including any interrupted motion.
  function moveShortcuts(dock, animate) {
    if (shortcuts.classList.contains("rail") === dock) return;
    const before = icons.map((icon) => icon.getBoundingClientRect());
    for (const icon of icons) {
      for (const animation of icon.getAnimations()) animation.cancel();
    }
    shortcuts.classList.toggle("rail", dock);
    if (!animate || reduceMotion.matches) return;

    const after = icons.map((icon) => icon.getBoundingClientRect());
    icons.forEach((icon, i) => {
      const start = before[i],
        end = after[i];
      const x = start.left - end.left + (start.width - end.width) / 2;
      const y = start.top - end.top + (start.height - end.height) / 2;
      const scale = start.width / end.width;
      // Sweep left first, fanning the icons apart as the row turns vertical.
      // Sample the same curve in reverse when moving back to the introduction.
      const frames = Array.from({ length: 13 }, (_, step) => {
        const t = step / 12;
        const progress = dock ? t : 1 - t;
        const horizontal = (1 - progress) ** 2;
        const vertical = progress ** 2;
        const spread = (i - 1) * 104 * progress * (1 - progress);
        const dx = x * (dock ? horizontal : 1 - horizontal);
        const dy = y * (dock ? 1 - vertical : vertical) + spread;
        const size = scale + (1 - scale) * t;
        return { transform: `translate(${dx}px, ${dy}px) scale(${size})` };
      });
      icon.animate(frames, { duration: 440, easing: "cubic-bezier(.25,.6,.28,1)" });
    });
  }

  function placeShortcuts(animate = false) {
    const rect = projects.getBoundingClientRect();
    const slotTop = slot.getBoundingClientRect().top;
    // A small dead band keeps tiny scroll reversals from toggling the layout.
    const threshold = shortcuts.classList.contains("rail") ? 54 : 30;
    moveShortcuts(slotTop <= threshold, animate);
    const active = rect.top < innerHeight * 0.33 && rect.bottom > innerHeight * 0.33;
    if (active !== projectLink.hasAttribute("aria-current")) {
      if (active) projectLink.setAttribute("aria-current", "location");
      else projectLink.removeAttribute("aria-current");
    }
  }
  addEventListener("scroll", () => placeShortcuts(true), { passive: true });
  addEventListener("resize", () => placeShortcuts());
  new ResizeObserver(() => placeShortcuts()).observe(document.body);
  placeShortcuts();
  $("#resume").onclick = () => $("#resume-modal").showModal();
}
