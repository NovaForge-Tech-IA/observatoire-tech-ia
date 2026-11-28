/* Zyveriq — micro-interactions légères et accessibles */
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const candidates = document.querySelectorAll("main section, main article, .feature, .article, .stat, .challenge-card, .panel, .tile");
  if ("IntersectionObserver" in window && !reduce) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("zy-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
    candidates.forEach((el, i) => {
      if (i < 36) { el.classList.add("zy-reveal"); observer.observe(el); }
    });
  } else candidates.forEach(el => el.classList.add("zy-visible"));

  if (!reduce && !coarse) {
    document.querySelectorAll(".feature, .article, .stat, .challenge-card, .panel, .tile").forEach(card => {
      card.classList.add("zy-depth");
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.setProperty("--zy-rx", (y * -2.2).toFixed(2) + "deg");
        card.style.setProperty("--zy-ry", (x * 2.8).toFixed(2) + "deg");
      }, { passive: true });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--zy-rx", "0deg");
        card.style.setProperty("--zy-ry", "0deg");
      }, { passive: true });
    });
  }
})();