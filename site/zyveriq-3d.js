/* Zyveriq — scène d'accueil et easter egg du logo, sans dépendance externe. */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = document.querySelector(".zy-hero-scene");
  const brand = document.querySelector(".brand-lockup");
  if (scene && !reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    scene.addEventListener("pointermove", (event) => {
      const rect = scene.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      scene.style.setProperty("--scene-tilt-x", (y * -5).toFixed(2) + "deg");
      scene.style.setProperty("--scene-tilt-y", (x * 7).toFixed(2) + "deg");
      scene.style.transform = "translateY(-50%) rotateX(" + (y * -3).toFixed(2) + "deg) rotateY(" + (x * 4).toFixed(2) + "deg)";
    }, { passive: true });
    scene.addEventListener("pointerleave", () => {
      scene.style.transform = "translateY(-50%)";
    }, { passive: true });
  }
  if (!brand || reduceMotion) return;
  const homeLink = brand.getAttribute("href");
  const current = window.location.pathname;
  const isHome = current.endsWith("/index.html") || current.endsWith("/");
  if (!isHome || homeLink !== "./index.html") return;
  let timer;
  let toast;
  brand.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    brand.classList.remove("zy-logo-surprise");
    void brand.offsetWidth;
    brand.classList.add("zy-logo-surprise");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "zy-secret-spark";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.append(toast);
    }
    const lang = (document.documentElement.lang || "fr").slice(0, 2);
    const messages = {
      fr: "✨ Une petite surprise Zyveriq !",
      en: "✨ A little Zyveriq surprise!",
      es: "✨ ¡Una pequeña sorpresa Zyveriq!",
      de: "✨ Eine kleine Zyveriq-Überraschung!",
      pt: "✨ Uma pequena surpresa Zyveriq!",
      ar: "✨ مفاجأة صغيرة من زيفيريك!",
      zh: "✨ Zyveriq 的小惊喜！"
    };
    toast.textContent = messages[lang] || messages.fr;
    toast.classList.add("is-visible");
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      brand.classList.remove("zy-logo-surprise");
      toast?.classList.remove("is-visible");
    }, 1450);
  });
})();
