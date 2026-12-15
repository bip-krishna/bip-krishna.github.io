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
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let docked = false;
  let slide;

  function moveShortcuts(showRail) {
    if (docked === showRail) return;
    docked = showRail;
    if (reducedMotion.matches) {
      shortcuts.classList.toggle("rail", docked);
      return;
    }

    // Keep the panel mounted until it has slid out. Reversals continue
    // from the current frame, even if the user changes direction mid-slide.
    if (slide) {
      slide.reverse();
      return;
    }
    shortcuts.classList.add("rail");
    slide = shortcuts.animate(
      [
        { transform: "translate(calc(-100% - 4px), -50%)", opacity: 0 },
        { transform: "translate(0, -50%)", opacity: 1 },
      ],
      { duration: 500, easing: "cubic-bezier(0.42, 0, 0.58, 1)", fill: "both" },
    );
    if (!docked) {
      slide.currentTime = slide.effect.getTiming().duration;
      slide.reverse();
    }
    slide.onfinish = resetSlide;
  }

  function resetSlide() {
    if (slide) {
      slide.onfinish = null;
      slide.cancel();
    }
    slide = null;
    shortcuts.classList.toggle("rail", docked);
  }
  reducedMotion.addEventListener("change", resetSlide);

  function placeShortcuts() {
    const rect = projects.getBoundingClientRect();
    // Allow for the scroll padding above Projects and small scroll reversals.
    const bottom = slot.getBoundingClientRect().bottom;
    moveShortcuts(bottom <= (docked ? 18 : 6));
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
  const resume = $("#resume-modal");
  const viewer = $("#resume-viewer");
  const pdfUrl = $("#pdf").href;

  function embedResume() {
    const frame = document.createElement("iframe");
    frame.title = "Krishna Kumar Jha — Résumé (PDF)";
    frame.src = pdfUrl + "#view=FitH&navpanes=0";
    viewer.replaceChildren(frame);
  }

  // Touch browsers can show only the first page of a PDF inside an iframe.
  // Load the renderer only when needed, and read the same file as the download.
  async function renderResume() {
    const library = "https://cdn.jsdelivr.net/npm/pdfjs-dist@5.6.205/legacy/build/";
    const pdfjs = await import(library + "pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = library + "pdf.worker.min.mjs";
    const pdf = await pdfjs.getDocument(pdfUrl).promise;
    try {
      const pages = document.createDocumentFragment();
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 2.5 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", "Résumé page " + i + " of " + pdf.numPages);
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        pages.append(canvas);
      }
      viewer.replaceChildren(pages);
    } finally {
      await pdf.destroy();
    }
  }

  $("#resume").onclick = () => {
    resume.showModal();
    viewer.scrollTop = 0;
    if (viewer.hasChildNodes()) return;
    if (navigator.pdfViewerEnabled && !matchMedia("(pointer: coarse)").matches) {
      embedResume();
    } else {
      viewer.textContent = "Loading résumé…";
      renderResume().catch(embedResume);
    }
  };
}
