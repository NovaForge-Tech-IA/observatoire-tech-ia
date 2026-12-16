/* Zyveriq privacy preferences. No analytics or advertising script is loaded by this module. */
(() => {
  "use strict";
  const KEY = "zyveriq.privacy.v1";
  const language = (document.documentElement.lang || "fr").slice(0, 2);
  const copy = {
    fr: {
      title: "Vos choix de confidentialité",
      body: "Zyveriq conserve les éléments nécessaires au fonctionnement, comme votre session et vos préférences. Aucun cookie publicitaire ni outil de mesure d’audience n’est actuellement activé.",
      essential: "Stockage essentiel — toujours actif",
      analytics: "Mesure d’audience facultative",
      note: "Aucun outil de mesure d’audience n’est actuellement chargé. Si cela change, votre choix sera respecté.",
      accept: "Tout accepter",
      reject: "Tout refuser",
      manage: "Personnaliser",
      save: "Enregistrer mes choix",
      settings: "Paramètres de confidentialité",
      close: "Fermer"
    },
    en: {
      title: "Your privacy choices",
      body: "Zyveriq stores what is needed to work, such as your session and preferences. No advertising cookies or audience measurement tools are currently enabled.",
      essential: "Essential storage — always active",
      analytics: "Optional audience measurement",
      note: "No audience measurement tool is currently loaded. If that changes, your choice will be respected.",
      accept: "Accept all",
      reject: "Reject all",
      manage: "Customize",
      save: "Save my choices",
      settings: "Privacy settings",
      close: "Close"
    },
    es: {
      title: "Tus opciones de privacidad",
      body: "Zyveriq guarda lo necesario para funcionar, como tu sesión y tus preferencias. Actualmente no hay cookies publicitarias ni herramientas de medición activadas.",
      essential: "Almacenamiento esencial — siempre activo",
      analytics: "Medición de audiencia opcional",
      note: "Actualmente no se carga ninguna herramienta de medición. Si cambia, se respetará tu elección.",
      accept: "Aceptar todo",
      reject: "Rechazar todo",
      manage: "Personalizar",
      save: "Guardar mis opciones",
      settings: "Configuración de privacidad",
      close: "Cerrar"
    },
    de: {
      title: "Deine Datenschutzeinstellungen",
      body: "Zyveriq speichert nur für den Betrieb notwendige Daten wie Sitzung und Einstellungen. Werbe-Cookies und Reichweitenmessung sind derzeit nicht aktiviert.",
      essential: "Notwendiger Speicher — immer aktiv",
      analytics: "Optionale Reichweitenmessung",
      note: "Derzeit ist kein Messdienst geladen. Falls sich das ändert, wird deine Auswahl berücksichtigt.",
      accept: "Alle akzeptieren",
      reject: "Alle ablehnen",
      manage: "Anpassen",
      save: "Auswahl speichern",
      settings: "Datenschutzeinstellungen",
      close: "Schließen"
    },
    pt: {
      title: "As suas opções de privacidade",
      body: "A Zyveriq guarda o necessário para funcionar, como a sessão e as preferências. Não há cookies publicitários nem ferramentas de medição de audiência ativados.",
      essential: "Armazenamento essencial — sempre ativo",
      analytics: "Medição de audiência opcional",
      note: "Nenhuma ferramenta de medição está carregada neste momento. Se isso mudar, a sua escolha será respeitada.",
      accept: "Aceitar tudo",
      reject: "Rejeitar tudo",
      manage: "Personalizar",
      save: "Guardar escolhas",
      settings: "Definições de privacidade",
      close: "Fechar"
    },
    ar: {
      title: "خيارات الخصوصية",
      body: "تحتفظ Zyveriq بما يلزم للتشغيل، مثل الجلسة والتفضيلات. لا تُفعّل حاليًا ملفات تعريف ارتباط إعلانية أو أدوات قياس الجمهور.",
      essential: "التخزين الضروري — نشط دائمًا",
      analytics: "قياس اختياري للجمهور",
      note: "لا يتم تحميل أي أداة قياس حاليًا. إذا تغير ذلك، فسيتم احترام اختيارك.",
      accept: "قبول الكل",
      reject: "رفض الكل",
      manage: "تخصيص",
      save: "حفظ اختياراتي",
      settings: "إعدادات الخصوصية",
      close: "إغلاق"
    },
    zh: {
      title: "隐私选项",
      body: "Zyveriq 仅保存运行所需的信息，例如会话和偏好设置。目前未启用广告 Cookie 或受众统计工具。",
      essential: "必要存储 — 始终启用",
      analytics: "可选受众统计",
      note: "目前未加载受众统计工具。如有变化，我们会遵循你的选择。",
      accept: "全部接受",
      reject: "全部拒绝",
      manage: "自定义",
      save: "保存选择",
      settings: "隐私设置",
      close: "关闭"
    }
  };
  const t = copy[language] || copy.fr;
  const read = () => {
    try {
      const value = localStorage.getItem(KEY);
      if (value) return JSON.parse(value);
    } catch {}
    try { return JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch { return null; }
  };
  const save = (analytics) => {
    const value = { essential: true, analytics: Boolean(analytics), updatedAt: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(value)); } catch {}
    try { sessionStorage.setItem(KEY, JSON.stringify(value)); } catch {}
    renderSettingsButton();
    document.querySelector(".zy-privacy-panel")?.remove();
  };
  const style = document.createElement("style");
  style.textContent = `
    .zy-privacy-panel{position:fixed;z-index:10000;left:50%;bottom:76px;transform:translateX(-50%);width:min(620px,calc(100% - 24px));padding:18px;border:1px solid #cbd5ca;border-radius:16px;background:#fffefa;color:#24352b;box-shadow:0 16px 50px #101a1730;font:14px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}
    .zy-privacy-panel h2{margin:0 0 7px;font-size:17px;line-height:1.3}
    .zy-privacy-panel p{margin:0 0 12px;color:#59685e;font-size:12px}
    .zy-privacy-panel .zy-privacy-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
    .zy-privacy-panel button,.zy-privacy-settings{border:1px solid #cbd5ca;border-radius:9px;padding:9px 12px;background:#fff;color:#24352b;font:700 12px system-ui;cursor:pointer}
    .zy-privacy-panel button.primary{background:#315c43;color:white;border-color:#315c43}
    .zy-privacy-panel label{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:650;margin:10px 0}
    .zy-privacy-panel input{accent-color:#315c43}
    .zy-privacy-panel .zy-privacy-note{font-size:11px;color:#69756b}
    .zy-privacy-settings{position:fixed;z-index:9998;right:12px;bottom:76px;opacity:.94}
    @media(min-width:760px){.zy-privacy-panel{bottom:18px}.zy-privacy-settings{bottom:12px}}\n    @media(prefers-color-scheme:dark){.zy-privacy-panel{background:#1b2430;color:#f1f5f2;border-color:#3a4b40}.zy-privacy-panel p,.zy-privacy-panel .zy-privacy-note{color:#c1ccc4}.zy-privacy-panel button,.zy-privacy-settings{background:#27352e;color:#f1f5f2;border-color:#53675a}.zy-privacy-panel button.primary{background:#4b7959;border-color:#4b7959}}
    @media(prefers-reduced-motion:no-preference){.zy-privacy-panel{animation:zy-privacy-in .2s ease-out}@keyframes zy-privacy-in{from{opacity:0;translate:0 8px}to{opacity:1;translate:0 0}}}
  `;
  document.head.append(style);
  function renderSettingsButton() {
    if (document.querySelector(".zy-privacy-settings")) return;
    const button = document.createElement("button");
    button.className = "zy-privacy-settings";
    button.type = "button";
    button.textContent = t.settings;
    button.addEventListener("click", () => renderPanel(true));
    document.body.append(button);
  }
  function renderPanel(settings) {
    document.querySelector(".zy-privacy-panel")?.remove();
    document.querySelector(".zy-privacy-settings")?.remove();
    const previous = read();
    const panel = document.createElement("section");
    panel.className = "zy-privacy-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-labelledby", "zy-privacy-title");
    const title = document.createElement("h2");
    title.id = "zy-privacy-title";
    title.textContent = t.title;
    const body = document.createElement("p");
    body.textContent = t.body;
    panel.append(title, body);
    if (settings) {
      const essential = document.createElement("label");
      const essentialInput = document.createElement("input");
      essentialInput.type = "checkbox";
      essentialInput.checked = true;
      essentialInput.disabled = true;
      essential.append(essentialInput, document.createTextNode(t.essential));
      const optional = document.createElement("label");
      const optionalInput = document.createElement("input");
      optionalInput.type = "checkbox";
      optionalInput.checked = Boolean(previous?.analytics);
      optional.append(optionalInput, document.createTextNode(t.analytics));
      const note = document.createElement("p");
      note.className = "zy-privacy-note";
      note.textContent = t.note;
      panel.append(essential, optional, note);
      const actions = document.createElement("div");
      actions.className = "zy-privacy-actions";
      const saveButton = document.createElement("button");
      saveButton.className = "primary";
      saveButton.textContent = t.save;
      saveButton.addEventListener("click", () => save(optionalInput.checked));
      const rejectButton = document.createElement("button");
      rejectButton.textContent = t.reject;
      rejectButton.addEventListener("click", () => save(false));
      actions.append(saveButton, rejectButton);
      panel.append(actions);
    } else {
      const actions = document.createElement("div");
      actions.className = "zy-privacy-actions";
      const accept = document.createElement("button");
      accept.className = "primary";
      accept.textContent = t.accept;
      accept.addEventListener("click", () => save(true));
      const reject = document.createElement("button");
      reject.textContent = t.reject;
      reject.addEventListener("click", () => save(false));
      const manage = document.createElement("button");
      manage.textContent = t.manage;
      manage.addEventListener("click", () => renderPanel(true));
      actions.append(accept, reject, manage);
      panel.append(actions);
    }
    document.body.append(panel);
  }
  if (!read()) renderPanel(false);
  else renderSettingsButton();
})();
