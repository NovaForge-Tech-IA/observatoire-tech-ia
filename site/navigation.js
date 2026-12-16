/* Zyveriq — navigation persistante en bas de chaque page. */
(() => {
  if (!document.querySelector("script[data-zyveriq-privacy]")) {
    const privacy = document.createElement("script");
    privacy.src = "./privacy-consent.js";
    privacy.dataset.zyveriqPrivacy = "true";
    document.head.append(privacy);
  }
  if (document.querySelector(".zy-bottom-nav")) return;
  const labels = {
    fr: ["Accueil", "Actualités", "Défis", "Atelier", "Pilotage", "Compte", "Communauté"],
    en: ["Home", "News", "Challenges", "Studio", "Dashboard", "Account", "Community"],
    es: ["Inicio", "Noticias", "Retos", "Taller", "Panel", "Cuenta", "Comunidad"],
    de: ["Start", "News", "Aufgaben", "Studio", "Übersicht", "Konto", "Community"],
    pt: ["Início", "Notícias", "Desafios", "Estúdio", "Painel", "Conta", "Comunidade"],
    ar: ["الرئيسية", "الأخبار", "التحديات", "الاستوديو", "لوحة التحكم", "الحساب", "المجتمع"],
    zh: ["首页", "新闻", "挑战", "工作室", "控制台", "账户", "社区"]
  };
  const lang = (document.documentElement.lang || "fr").slice(0, 2);
  let words = labels[lang] || labels.fr;
  const onHome = /(?:^|\/)index\.html$/.test(location.pathname) || location.pathname.endsWith("/");
  const targets = [
    onHome ? "#accueil" : "./index.html#accueil",
    onHome ? "#publications" : "./index.html#publications",
    onHome ? "#challenges" : "./index.html#challenges",
    "./atelier.html",
    "./espace.html",
    "./compte.html",
    "./communaute.html"
  ];
  const icons = [
    '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>',
    '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
    '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
    '<path d="M4 6h16M4 12h16M4 18h16"/>',
    '<circle cx="12" cy="8" r="3.5"/><path d="M5 21c.7-4 3-6 7-6s6.3 2 7 6"/>',
    '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c.5-3.5 2.7-5.5 6.5-5.5s6 2 6.5 5.5M15 15c3.5-.5 5.7 1.2 6.5 4"/>'
  ];
  const nav = document.createElement("nav");
  nav.className = "zy-bottom-nav";
  nav.setAttribute("aria-label", lang === "en" ? "Main navigation" : "Navigation principale");
  targets.forEach((href, i) => {
    const a = document.createElement("a");
    a.href = href;
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[i] + '</svg><span></span>';
    a.querySelector("span").textContent = words[i];
    if ((i === 0 && onHome && location.hash === "#accueil") ||
        (i === 1 && onHome && location.hash === "#publications") ||
        (i === 2 && onHome && location.hash === "#challenges") ||
        (i === 3 && location.pathname.endsWith("/atelier.html")) ||
        (i === 4 && location.pathname.endsWith("/espace.html")) ||
        (i === 5 && location.pathname.endsWith("/compte.html")) ||
        (i === 6 && location.pathname.endsWith("/communaute.html")) ) {
      a.setAttribute("aria-current", "page");
    }
    nav.append(a);
  });
  const style = document.createElement("style");
  style.textContent = `
    .zy-bottom-nav{position:fixed;z-index:10000;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(720px,calc(100% - 20px));display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px;padding:7px;background:#17191f;border:1px solid #515866;border-radius:17px;box-shadow:0 10px 35px rgba(0,0,0,.34);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
    .zy-bottom-nav a{min-width:0;min-height:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:7px 3px;border:1px solid transparent;border-radius:12px;color:#e8ebf2!important;text-decoration:none!important;font:650 10px/1.2 system-ui,sans-serif;text-align:center;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
    .zy-bottom-nav a[aria-current="page"]{background:#39465c;border:1px solid #8294b5;color:#fff!important;box-shadow:inset 0 0 0 1px #ffffff18}
    .zy-bottom-nav a:focus-visible{outline:3px solid #b9c9ed;outline-offset:2px}
    .zy-bottom-nav a:active{background:#4b5b76;color:#fff!important;transform:scale(.97)}
    .zy-bottom-nav svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
    .zy-bottom-nav span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    body{padding-bottom:calc(88px + env(safe-area-inset-bottom))!important}
    @media(max-width:900px){.shell{grid-template-columns:minmax(0,1fr)!important}aside{position:relative!important;top:auto!important;height:auto!important;padding:10px 14px!important;border-right:0!important;border-bottom:1px solid #303030!important}.brand{padding:0 4px 8px!important}.nav,.navlabel,.nav-divider,.sidebottom{display:none!important}main{padding-top:18px!important}}
    @media(min-width:901px){.zy-bottom-nav{bottom:18px}.zy-bottom-nav a{flex-direction:row;gap:8px;padding:8px 12px;font-size:12px}.zy-bottom-nav svg{width:17px;height:17px}body{padding-bottom:100px!important}}
    @media(prefers-reduced-motion:reduce){.zy-bottom-nav{backdrop-filter:none;-webkit-backdrop-filter:none}}
  `;
  document.head.append(style);
  document.body.append(nav);

  // Une seule source de vérité pour la case active : URL + position réelle.
  const links = Array.from(nav.querySelectorAll("a"));
  const setActive = (activeLink) => {
    links.forEach((link) => {
      if (link === activeLink) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  };
  const pageLink = () => {
    const path = location.pathname.replace(/\/$/, "");
    if (path.endsWith("/atelier.html")) return links[3];
    if (path.endsWith("/espace.html")) return links[4];
    if (path.endsWith("/compte.html")) return links[5];
    if (path.endsWith("/communaute.html")) return links[6];
    if (!onHome) return null;
    const hash = location.hash;
    if (hash === "#publications") return links[1];
    if (hash === "#challenges") return links[2];
    return links[0];
  };

  const updateActiveFromScroll = () => {
    if (!onHome) {
      const current = pageLink();
      if (current) setActive(current);
      return;
    }
    const activationLine = Math.max(100, Math.min(window.innerHeight * 0.35, 220));
    const sections = [
      { element: document.getElementById("accueil"), link: links[0] },
      { element: document.getElementById("publications"), link: links[1] },
      // La rubrique Documentaires appartient à l'onglet Actualités.
      { element: document.getElementById("documentaires"), link: links[1] },
      { element: document.getElementById("challenges"), link: links[2] }
    ].filter((item) => item.element);
    let active = sections[0];
    for (const item of sections) {
      if (item.element.getBoundingClientRect().top <= activationLine) active = item;
    }
    if (active) setActive(active.link);
  };

  let scrollFrame = 0;
  const scheduleScrollUpdate = () => {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      updateActiveFromScroll();
    });
  };
  links.forEach((link) => {
    link.addEventListener("click", () => setActive(link));
  });
  window.addEventListener("scroll", scheduleScrollUpdate, { passive: true });
  window.addEventListener("resize", scheduleScrollUpdate, { passive: true });
  window.addEventListener("hashchange", () => {
    const current = pageLink();
    if (current) setActive(current);
    scheduleScrollUpdate();
  });
  window.addEventListener("popstate", () => {
    const current = pageLink();
    if (current) setActive(current);
    scheduleScrollUpdate();
  });
  // État initial, y compris quand l'accueil est ouvert sans fragment d'URL.
  const initialPageLink = pageLink();
  if (initialPageLink) setActive(initialPageLink);
  scheduleScrollUpdate();

  const refreshLanguage = () => {
    const nextLang = (document.documentElement.lang || "fr").slice(0, 2);
    words = labels[nextLang] || labels.fr;
    nav.setAttribute("aria-label", nextLang === "en" ? "Main navigation" : "Navigation principale");
    nav.querySelectorAll("a span").forEach((span, index) => {
      span.textContent = words[index];
    });
  };
  new MutationObserver(refreshLanguage).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["lang"]
  });
  document.getElementById("language")?.addEventListener("change", refreshLanguage);
})();