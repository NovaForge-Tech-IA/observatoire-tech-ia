/* Zyveriq — navigation persistante en bas de chaque page. */
(() => {
  if (document.querySelector(".zy-bottom-nav")) return;
  const labels = {
    fr: ["Accueil", "Actualités", "Défis", "Atelier", "Objectifs", "Pilotage"],
    en: ["Home", "News", "Challenges", "Studio", "Goals", "Dashboard"],
    es: ["Inicio", "Noticias", "Retos", "Taller", "Objetivos", "Panel"],
    de: ["Start", "News", "Aufgaben", "Studio", "Ziele", "Übersicht"],
    pt: ["Início", "Notícias", "Desafios", "Estúdio", "Objetivos", "Painel"],
    ar: ["الرئيسية", "الأخبار", "التحديات", "الاستوديو", "الأهداف", "لوحة التحكم"],
    zh: ["首页", "新闻", "挑战", "工作室", "目标", "控制台"]
  };
  const lang = (document.documentElement.lang || "fr").slice(0, 2);
  let words = labels[lang] || labels.fr;
  const onHome = /(?:^|\/)index\.html$/.test(location.pathname) || location.pathname.endsWith("/");
  const targets = [
    onHome ? "#accueil" : "./index.html#accueil",
    onHome ? "#publications" : "./index.html#publications",
    onHome ? "#challenges" : "./index.html#challenges",
    "./atelier.html",
    "./objectifs.html",
    "./espace.html"
  ];
  const icons = [
    '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>',
    '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
    '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
    '<path d="M4 5h16M4 12h16M4 19h16"/>',
    '<path d="M4 6h16M4 12h16M4 18h16"/>'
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
        (i === 4 && location.pathname.endsWith("/objectifs.html")) ||
        (i === 5 && location.pathname.endsWith("/espace.html"))) {
      a.setAttribute("aria-current", "page");
    }
    nav.append(a);
  });
  const style = document.createElement("style");
  style.textContent = `
    .zy-bottom-nav{position:fixed;z-index:10000;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(720px,calc(100% - 24px));display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;padding:8px;background:rgba(25,29,38,.96);border:1px solid rgba(255,255,255,.16);border-radius:16px;box-shadow:0 10px 35px rgba(0,0,0,.28);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
    .zy-bottom-nav a{min-width:0;min-height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:5px 3px;border-radius:10px;color:#e8ebf2!important;text-decoration:none!important;font:600 10px/1.2 system-ui,sans-serif;text-align:center}
    .zy-bottom-nav a[aria-current="page"]{background:#46536d;color:#fff!important}
    .zy-bottom-nav svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
    .zy-bottom-nav span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    body{padding-bottom:calc(88px + env(safe-area-inset-bottom))!important}
    @media(min-width:900px){.zy-bottom-nav{bottom:18px}.zy-bottom-nav a{flex-direction:row;gap:8px;padding:8px 12px;font-size:12px}.zy-bottom-nav svg{width:17px;height:17px}body{padding-bottom:100px!important}}
    @media(prefers-reduced-motion:reduce){.zy-bottom-nav{backdrop-filter:none;-webkit-backdrop-filter:none}}
  `;
  document.head.append(style);
  document.body.append(nav);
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