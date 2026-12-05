/* ZYVERIQ — animation Canvas déterminée par la position de défilement.
   Aucun fichier d'images, CDN, framework ou service payant requis. */
(() => {
  "use strict";
  if (document.querySelector(".zy-scroll-story")) return;
  const main = document.querySelector("main");
  if (!main) return;

  const section = document.createElement("section");
  section.className = "zy-scroll-story";
  section.setAttribute("aria-label", "Présentation animée de l'écosystème Zyveriq");
  section.innerHTML =
    '<div class="zy-story-sticky">' +
      '<canvas class="zy-story-canvas" aria-hidden="true"></canvas>' +
      '<div class="zy-story-vignette"></div>' +
      '<div class="zy-story-progress" aria-hidden="true"><i></i></div>' +
      '<nav class="zy-story-nav" aria-label="Navigation de la présentation">' +
        '<strong>ZYVERIQ</strong><span>UN ÉCOSYSTÈME QUI PREND FORME</span>' +
      '</nav>' +
      '<div class="zy-story-copy" aria-live="polite">' +
        '<article class="is-active"><span class="zy-story-kicker">01 / LE NOYAU</span><h2>Tout commence par une idée.</h2><p>Un espace unique pour explorer la technologie, comprendre l’intelligence artificielle et créer.</p></article>' +
        '<article><span class="zy-story-kicker">02 / LES CONNEXIONS</span><h2>Les outils prennent forme.</h2><p>Les composants se relient : connaissances, applications, agents et projets avancent ensemble.</p></article>' +
        '<article><span class="zy-story-kicker">03 / L’ÉCOSYSTÈME</span><h2>Tout fonctionne ensemble.</h2><p>Un environnement ouvert, évolutif et conçu pour donner vie aux idées de sa communauté.</p></article>' +
      '</div>' +
      '<div class="zy-story-hint"><b>↓</b> FAITES DÉFILER POUR EXPLORER</div>' +
    '</div>' +
    '<div class="zy-story-end"><h2>La technologie, en mouvement.</h2><p>Explore les contenus, découvre les outils et construis la suite avec Zyveriq.</p><a class="zy-story-cta" href="#accueil">Explorer Zyveriq</a></div>';

  const styleLink = document.querySelector('link[href*="zyveriq-scroll-story.css"]');
  if (!styleLink) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "./zyveriq-scroll-story.css";
    document.head.appendChild(link);
  }
  main.insertBefore(section, main.firstChild);

  const canvas = section.querySelector("canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const progressBar = section.querySelector(".zy-story-progress i");
  const texts = Array.from(section.querySelectorAll(".zy-story-copy article"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0, height = 0, dpr = 1, progress = 0, target = 0, raf = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.7);
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(progress);
  }

  function roundedRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function line(x1, y1, x2, y2, color, size) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = size || 1;
    ctx.stroke();
  }

  function draw(p) {
    if (!ctx || !width || !height) return;
    const w = width, h = height;
    const compact = w < 700;
    const cx = w * (compact ? .5 : .69);
    const cy = h * (compact ? .64 : .55);
    const scale = Math.min(w, h) * (compact ? .24 : .22);
    const phase = p * Math.PI * 2;
    const ease = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
    const build = ease((p - .12) / .42);
    const expand = ease((p - .48) / .34);
    const complete = ease((p - .78) / .2);

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#0b111c");
    bg.addColorStop(.55, "#111e2c");
    bg.addColorStop(1, "#080b12");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, scale * 3.8);
    glow.addColorStop(0, "rgba(70,170,170,.20)");
    glow.addColorStop(.5, "rgba(65,105,150,.08)");
    glow.addColorStop(1, "rgba(5,10,18,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Sol en perspective : les lignes avancent avec le scroll.
    ctx.save();
    ctx.translate(cx, cy + scale * 1.2);
    ctx.strokeStyle = "rgba(135,180,190,.12)";
    ctx.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      line(i * scale * .25, 0, i * scale * 1.1, scale * 2.1, "rgba(135,180,190,.10)", 1);
    }
    for (let j = 0; j < 9; j++) {
      const yy = (j / 8) * scale * 1.7;
      line(-scale * 2.8, yy, scale * 2.8, yy, "rgba(135,180,190," + (.12 - j * .009) + ")", 1);
    }
    ctx.restore();

    // Orbites et noyau central.
    const orbitCount = 3 + Math.round(expand * 3);
    for (let i = 0; i < orbitCount; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * .72) + phase * (i % 2 ? -.08 : .08));
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * (1.05 + i * .16 + expand * .34), scale * (.36 + i * .07), -.22, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(133,211,211," + (.25 - i * .025) + ")";
      ctx.lineWidth = i === 0 ? 1.6 : 1;
      ctx.stroke();
      ctx.restore();
    }

    const coreR = scale * (.48 + build * .07);
    const coreGlow = ctx.createRadialGradient(cx - coreR * .25, cy - coreR * .3, 1, cx, cy, coreR * 1.8);
    coreGlow.addColorStop(0, "#e1ffff");
    coreGlow.addColorStop(.18, "#75c9c7");
    coreGlow.addColorStop(.55, "#276b7b");
    coreGlow.addColorStop(1, "#102b42");
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fillStyle = coreGlow;
    ctx.fill();
    ctx.strokeStyle = "rgba(206,255,255,.72)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Couches qui s'écartent puis se réassemblent en un système.
    const layers = 5;
    for (let i = 0; i < layers; i++) {
      const angle = (Math.PI * 2 * i / layers) + phase * .08;
      const distance = scale * (.92 + expand * .78) * (1 - complete * .22);
      const x = cx + Math.cos(angle) * distance;
      const y = cy + Math.sin(angle) * distance * .62;
      const size = scale * (.22 + build * .04);
      ctx.save();
      ctx.translate(x, y + (1 - build) * scale * .18);
      ctx.rotate(angle + .3);
      roundedRect(-size * .72, -size * .48, size * 1.44, size * .96, 9);
      const layerGrad = ctx.createLinearGradient(-size, -size, size, size);
      layerGrad.addColorStop(0, "#b8e9df");
      layerGrad.addColorStop(1, "#567f9c");
      ctx.fillStyle = layerGrad;
      ctx.globalAlpha = .45 + build * .5;
      ctx.fill();
      ctx.strokeStyle = "rgba(223,255,248,.72)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      line(cx + Math.cos(angle) * coreR, cy + Math.sin(angle) * coreR,
           x - Math.cos(angle) * size * .5, y - Math.sin(angle) * size * .3,
           "rgba(145,224,220," + (.18 + build * .55) + ")", 1.2);
    }

    // Réseau de points : les connexions s'allument progressivement.
    const nodes = 18;
    for (let i = 0; i < nodes; i++) {
      const a = i * 2.399 + phase * .035;
      const r = scale * (1.45 + (i % 4) * .2 + expand * .65);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * .58;
      const visible = Math.min(1, Math.max(0, (p * 1.7 - i / nodes * .75)));
      if (visible <= 0) continue;
      line(cx, cy, x, y, "rgba(112,201,205," + (.06 + visible * .22) + ")", 1);
      ctx.beginPath();
      ctx.arc(x, y, 2 + visible * 2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(190,245,232," + (.25 + visible * .65) + ")";
      ctx.fill();
    }

    // Modules applicatifs qui apparaissent autour du noyau.
    const labels = ["IA", "LAB", "DATA", "APPS", "OPEN", "DEV"];
    labels.forEach((label, i) => {
      const a = (i / labels.length) * Math.PI * 2 - Math.PI / 2 + phase * .025;
      const r = scale * (1.95 + expand * .55);
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r * .62;
      const alpha = expand * (1 - complete * .1);
      if (alpha < .03) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      roundedRect(x - 29, y - 15, 58, 30, 8);
      ctx.fillStyle = "rgba(19,35,48,.88)";
      ctx.fill();
      ctx.strokeStyle = "rgba(146,218,210,.62)";
      ctx.stroke();
      ctx.fillStyle = "#e7fffb";
      ctx.font = "700 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, y);
      ctx.restore();
      line(cx, cy, x, y, "rgba(120,215,208," + alpha * .24 + ")", 1);
    });

    // Fine poussière lumineuse, stable et légère.
    for (let i = 0; i < 46; i++) {
      const x = (i * 97.31 % w);
      const y = (i * 53.77 % h);
      ctx.fillStyle = "rgba(207,231,242," + (.12 + (i % 4) * .035) + ")";
      ctx.fillRect(x, y, 1, 1);
    }
  }

  function getProgress() {
    const rect = section.getBoundingClientRect();
    const travel = Math.max(1, section.offsetHeight - window.innerHeight);
    return Math.max(0, Math.min(1, -rect.top / travel));
  }

  function updateText(p) {
    const active = p < .34 ? 0 : (p < .69 ? 1 : 2);
    texts.forEach((item, index) => {
      const on = index === active;
      item.classList.toggle("is-active", on);
      item.setAttribute("aria-hidden", on ? "false" : "true");
    });
    progressBar.style.width = (p * 100).toFixed(2) + "%";
  }

  function render() {
    raf = 0;
    const next = getProgress();
    target = next;
    progress += (target - progress) * (reduceMotion ? 1 : .16);
    if (Math.abs(target - progress) < .001) progress = target;
    draw(progress);
    updateText(progress);
    if (Math.abs(target - progress) >= .001) raf = requestAnimationFrame(render);
  }

  function requestRender() {
    if (!raf) raf = requestAnimationFrame(render);
  }

  if (reduceMotion) {
    section.style.minHeight = "0";
    section.querySelector(".zy-story-sticky").style.position = "relative";
    section.querySelector(".zy-story-sticky").style.height = "auto";
    section.querySelector(".zy-story-sticky").style.minHeight = "620px";
    texts.forEach((item) => { item.classList.add("is-active"); item.setAttribute("aria-hidden", "false"); });
  } else {
    window.addEventListener("scroll", requestRender, { passive: true });
  }
  window.addEventListener("resize", resize, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  resize();
  requestRender();
})();