/* Zyveriq — mouvements 3D accessibles sur souris et écran tactile */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cards = document.querySelectorAll(".feature, .article, .stat, .challenge-card, .panel, .tile, .method-page .note");
  const candidates = document.querySelectorAll("main section, main article, .feature, .article, .stat, .challenge-card, .panel, .tile, .method-page .hero, .method-page .note");

  if (!reduce && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("zy-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -18px 0px" });
    candidates.forEach((el, i) => {
      if (i < 48) { el.classList.add("zy-reveal"); observer.observe(el); }
    });
  } else candidates.forEach(el => el.classList.add("zy-visible"));

  if (reduce) return;
  cards.forEach(card => {
    card.classList.add("zy-depth");
    card.addEventListener("pointerdown", () => {
      card.classList.add("zy-tap");
      window.setTimeout(() => card.classList.remove("zy-tap"), 420);
    }, { passive: true });
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.setProperty("--zy-rx", (y * -5).toFixed(2) + "deg");
        card.style.setProperty("--zy-ry", (x * 6).toFixed(2) + "deg");
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--zy-rx", "0deg");
        card.style.setProperty("--zy-ry", "0deg");
      }, { passive: true });
    }
  });
})();