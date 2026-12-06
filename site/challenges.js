/* ZYVERIQ — défis publics, participations privées et historique personnel. */
(() => {
  "use strict";
  const config = window.ZYVERIQ_AUTH_CONFIG || {};
  const API = (config.apiBaseUrl || "https://zyveriq-api.ahmedgeu1277.workers.dev").replace(/\/$/, "");
  const endpoint = API + "/v1/challenges";
  const status = document.getElementById("public-challenge-status");
  const box = document.getElementById("public-challenge-items");
  const refresh = document.getElementById("public-challenge-refresh");
  const themeSelect = document.getElementById("public-challenge-theme");
  const themeLabel = document.getElementById("public-challenge-theme-label");
  const authStatus = document.getElementById("challenge-auth-status");
  const loginButton = document.getElementById("challenge-login");
  const signupButton = document.getElementById("challenge-signup");
  const logoutButton = document.getElementById("challenge-logout");
  const profileForm = document.getElementById("challenge-profile-form");
  const profileInput = document.getElementById("challenge-pseudonym");
  const profileStatus = document.getElementById("challenge-profile-status");
  const profileSave = document.getElementById("challenge-profile-save");
  const historySection = document.getElementById("challenge-history-section");
  const historyStatus = document.getElementById("challenge-history-status");
  const historyItems = document.getElementById("challenge-history-items");
  if (!status || !box || !refresh || !themeSelect) return;

  const labels = {
    fr: { loading:"Chargement des défis publics…", error:"Catalogue indisponible. Réessaie plus tard.", empty:"Aucun défi public ouvert pour le moment.", refresh:"Actualiser", points:"points", available:"Défi public", lang:"Les descriptions du catalogue sont actuellement en français.", filter:"Filtrer par thème", all:"Tous les thèmes", count:"{visible} / {total} défis publics", submit:"Envoyer ma participation", textLabel:"Décris ta participation (30 à 5 000 caractères)", login:"Connecte-toi pour participer.", pending:"Participation envoyée. Elle attend une vérification par la modération.", duplicate:"Tu as déjà envoyé une participation pour ce défi.", profile:"Crée d’abord ton pseudonyme pour participer.", history:"Mes participations", clubLabel:"Attribuer les points à un club (facultatif)", noClub:"Points personnels uniquement", clubNotMember:"Tu dois être membre du club choisi.", submitted:"En attente de validation", approved:"Validée", rejected:"Refusée", pointsEarned:"points attribués", noHistory:"Tu n’as pas encore envoyé de participation.", authReady:"Connecte-toi pour envoyer une participation et suivre tes validations.", authOff:"Connexion indisponible : la configuration Auth0 n’est pas terminée.", loggedIn:"Compte connecté. Tu peux participer aux défis publics.", profileReady:"Pseudonyme enregistré. Tu peux maintenant participer.", loginError:"La connexion n’a pas pu démarrer. Réessaie plus tard.", apiError:"Le service est momentanément indisponible. Réessaie plus tard." },
    en: { loading:"Loading public challenges…", error:"Catalogue unavailable. Try again later.", empty:"No public challenges are currently open.", refresh:"Refresh", points:"points", available:"Public challenge", lang:"Challenge descriptions are currently available in French.", filter:"Filter by theme", all:"All themes", count:"{visible} / {total} public challenges", submit:"Send my submission", textLabel:"Describe your submission (30 to 5,000 characters)", login:"Sign in to participate.", pending:"Submission sent. It is waiting for moderator review.", duplicate:"You have already submitted this challenge.", profile:"Create your public pseudonym before participating.", history:"My submissions", clubLabel:"Attribute points to a club (optional)", noClub:"Personal points only", clubNotMember:"You must be a member of the selected club.", submitted:"Awaiting review", approved:"Approved", rejected:"Rejected", pointsEarned:"points awarded", noHistory:"You have not submitted anything yet.", authReady:"Sign in to submit your work and track reviews.", authOff:"Sign-in unavailable: Auth0 is not configured.", loggedIn:"Account connected. You can participate in public challenges.", profileReady:"Pseudonym saved. You can now participate.", loginError:"Could not start sign-in. Try again later.", apiError:"The service is temporarily unavailable. Try again later." }
  };
  const language = () => labels[document.documentElement.lang] || labels.fr;
  const configReady = Boolean(
    typeof config.domain === "string" && config.domain.trim() &&
    typeof config.clientId === "string" && config.clientId.trim() &&
    typeof config.audience === "string" && config.audience.trim() &&
    /^https:\/\//.test(API)
  );
  let items = [];
  let client = null;
  let accessToken = "";
  let signedIn = false;
  let profileReady = false;
  let ownSubmissions = [];
  let myClubs = [];
  const callbackUri = window.location.origin + window.location.pathname;
  const node = (tag, className, value) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined) element.textContent = String(value);
    return element;
  };
  const setAuthStatus = (value, error = false) => {
    authStatus.textContent = value;
    authStatus.setAttribute("role", error ? "alert" : "status");
  };
  async function api(path, options = {}) {
    if (!client) throw new Error("auth_unavailable");
    accessToken = await client.getTokenSilently({ authorizationParams: { audience: config.audience } });
    return fetch(API + path, {
      ...options,
      headers: {
        Accept: "application/json",
        Authorization: "Bearer " + accessToken,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      },
      cache: "no-store",
      credentials: "omit"
    });
  }
  function updateAuthControls() {
    loginButton.hidden = signedIn;
    signupButton.hidden = signedIn;
    logoutButton.hidden = !signedIn;
    profileForm.hidden = !signedIn || profileReady;
    historySection.hidden = !signedIn || !profileReady;
  }
  function renderHistory() {
    historyItems.replaceChildren();
    if (!ownSubmissions.length) {
      historyItems.append(node("p", "", language().noHistory));
      return;
    }
    for (const submission of ownSubmissions) {
      const row = node("article", "challenge-history-item");
      const details = node("div");
      details.append(node("strong", "", submission.challenge_title || submission.challenge_id));
      details.append(node("small", "", new Date(submission.submitted_at).toLocaleString()));
      const state = submission.status === "approved" ? language().approved :
        submission.status === "rejected" ? language().rejected : language().submitted;
      const result = node("span", submission.status === "approved" ? "challenge-status-approved" :
        submission.status === "rejected" ? "challenge-status-rejected" : "", state);
      if (submission.status === "approved" && Number(submission.awarded_points) > 0) {
        result.append(document.createTextNode(" · " + Number(submission.awarded_points) + " " + language().pointsEarned));
      }
      row.append(details, result);
      historyItems.append(row);
    }
  }
  async function loadHistory() {
    if (!signedIn || !profileReady) return;
    historyStatus.textContent = "Chargement…";
    try {
      const response = await api("/v1/me/submissions");
      const data = await response.json();
      if (!response.ok || data.ok !== true || !Array.isArray(data.items)) throw new Error("history_unavailable");
      ownSubmissions = data.items;
      historyStatus.textContent = "";
      renderHistory();
      applyFilter();
    } catch {
      historyStatus.textContent = language().apiError;
    }
  }
  function render(source) {
    box.replaceChildren();
    for (const item of source) {
      const card = node("article", "challenge-card");
      const meta = node("div", "challenge-number",
        Number(item.points || 0) + " " + language().points + " · " + item.theme + " · " + item.difficulty);
      const title = node("h3", "", item.title);
      const description = node("p", "", item.description);
      const prior = ownSubmissions.find(entry => entry.challenge_id === item.id);
      card.append(meta, title, description);
      if (!signedIn) {
        card.append(node("small", "challenge-local-note", language().login));
      } else if (!profileReady) {
        card.append(node("small", "challenge-local-note", language().profile));
      } else if (prior) {
        const state = prior.status === "approved" ? language().approved :
          prior.status === "rejected" ? language().rejected : language().submitted;
        card.append(node("small", "challenge-local-note", state));
      } else {
        const form = node("form", "challenge-submission-form");
        const label = node("label", "", language().textLabel);
        const textarea = node("textarea");
        textarea.required = true;
        textarea.minLength = 30;
        textarea.maxLength = 5000;
        textarea.name = "submission";
        const clubLabel = node("label", "", language().clubLabel);
        const clubSelect = node("select", "challenge-club-select");
        clubSelect.name = "club_id";
        const personalOption = node("option", "", language().noClub);
        personalOption.value = "";
        clubSelect.append(personalOption);
        for (const club of myClubs) {
          const option = node("option", "", club.name);
          option.value = club.id;
          clubSelect.append(option);
        }
        const submit = node("button", "", language().submit);
        submit.type = "submit";
        const feedback = node("span", "challenge-submission-status", "");
        form.append(label, textarea, clubLabel, clubSelect, submit, feedback);
        form.addEventListener("submit", async event => {
          event.preventDefault();
          const text = textarea.value.normalize("NFC").trim();
          if (text.length < 30 || text.length > 5000) {
            feedback.textContent = language().textLabel;
            textarea.focus();
            return;
          }
          submit.disabled = true;
          feedback.textContent = "Envoi…";
          try {
            const response = await api("/v1/challenges/" + encodeURIComponent(item.id) + "/submissions", {
              method: "POST", body: JSON.stringify({ text, ...(clubSelect.value ? { club_id: clubSelect.value } : {}) })
            });
            const result = await response.json();
            if (response.status === 403 && result.error === "club_membership_required") {
              feedback.textContent = language().clubNotMember;
              return;
            }
            if (response.status === 409 && result.error === "already_submitted") {
              feedback.textContent = language().duplicate;
              await loadHistory();
              return;
            }
            if (response.status === 403 && result.error === "profile_required") {
              profileReady = false;
              updateAuthControls();
              setAuthStatus(language().profile, true);
              render(items);
              return;
            }
            if (!response.ok || result.ok !== true) throw new Error("submission_failed");
            feedback.textContent = language().pending;
            await loadHistory();
          } catch {
            feedback.textContent = language().apiError;
          } finally {
            submit.disabled = false;
          }
        });
        card.append(form);
      }
      box.append(card);
    }
    if (!source.length) box.append(node("p", "empty", language().empty));
  }
  function updateThemeOptions() {
    const selected = themeSelect.value;
    const themes = [...new Set(items.map(item => typeof item.theme === "string" ? item.theme.trim() : "").filter(Boolean))].sort();
    themeSelect.replaceChildren();
    const all = node("option", "", language().all);
    all.value = "";
    themeSelect.append(all);
    for (const theme of themes) {
      const option = node("option", "", theme);
      option.value = theme;
      themeSelect.append(option);
    }
    if (themes.includes(selected)) themeSelect.value = selected;
    themeLabel.textContent = language().filter;
  }
  function applyFilter() {
    const selected = themeSelect.value;
    const visible = selected ? items.filter(item => item.theme === selected) : items;
    render(visible);
    status.textContent = language().count.replace("{visible}", visible.length).replace("{total}", items.length) + ". " + language().lang;
  }
  async function loadChallenges() {
    refresh.disabled = true;
    themeSelect.disabled = true;
    status.textContent = language().loading;
    try {
      const response = await fetch(endpoint + "?limit=50", {
        headers: { Accept: "application/json" }, cache: "no-store",
        credentials: "omit", signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error("catalogue_unavailable");
      const payload = await response.json();
      if (!payload || payload.ok !== true || !Array.isArray(payload.items) || payload.items.length > 50) throw new Error("invalid_catalogue");
      items = payload.items.filter(item => item && typeof item.id === "string" &&
        typeof item.title === "string" && typeof item.description === "string" &&
        typeof item.theme === "string" && Number.isFinite(Number(item.points)));
      updateThemeOptions();
      applyFilter();
    } catch {
      items = [];
      box.replaceChildren();
      status.textContent = language().error;
    } finally {
      refresh.disabled = false;
      themeSelect.disabled = false;
    }
  }
  async function loadMyClubs() {
    const response = await api("/v1/me/clubs");
    const data = await response.json();
    if (!response.ok || data.ok !== true || !Array.isArray(data.items)) throw new Error("clubs_unavailable");
    myClubs = data.items.filter(club => club && typeof club.id === "string" && typeof club.name === "string");
  }
  async function loadProfile() {
    const response = await api("/v1/profile");
    if (response.status === 404) {
      profileReady = false;
      updateAuthControls();
      setAuthStatus(language().profile);
      render(items);
      return;
    }
    const data = await response.json();
    if (!response.ok || data.ok !== true || !data.profile || typeof data.profile.pseudonym !== "string") {
      throw new Error("profile_unavailable");
    }
    profileReady = true;
    updateAuthControls();
    setAuthStatus(language().loggedIn + " (" + data.profile.pseudonym + ")");
    await loadMyClubs();
    await loadHistory();
    applyFilter();
  }
  async function initializeAuth() {
    if (!configReady || !window.auth0 || typeof window.auth0.createAuth0Client !== "function") {
      loginButton.disabled = true;
      signupButton.disabled = true;
      setAuthStatus(language().authOff);
      render(items);
      return;
    }
    loginButton.disabled = false;
    signupButton.disabled = false;
    try {
      client = await window.auth0.createAuth0Client({
        domain: config.domain,
        clientId: config.clientId,
        authorizationParams: { redirect_uri: callbackUri, audience: config.audience, scope: "openid profile email" },
        cacheLocation: "memory"
      });
      if (window.location.search.includes("code=") && window.location.search.includes("state=")) {
        await client.handleRedirectCallback();
        window.history.replaceState({}, document.title, callbackUri);
      }
      signedIn = await client.isAuthenticated();
      updateAuthControls();
      if (signedIn) {
        const identity = await api("/v1/me");
        const identityData = await identity.json();
        if (!identity.ok || identityData.ok !== true || identityData.authenticated !== true) {
          throw new Error("identity_unverified");
        }
        await loadProfile();
      } else {
        setAuthStatus(language().authReady);
        render(items);
      }
    } catch {
      signedIn = false;
      profileReady = false;
      updateAuthControls();
      loginButton.disabled = true;
      signupButton.disabled = true;
      setAuthStatus(language().apiError, true);
      render(items);
    }
  }
  async function startLogin(signup) {
    if (!client) return;
    loginButton.disabled = true;
    signupButton.disabled = true;
    try {
      await client.loginWithRedirect({ authorizationParams: {
        redirect_uri: callbackUri, audience: config.audience, ...(signup ? { screen_hint: "signup" } : {})
      } });
    } catch {
      loginButton.disabled = false;
      signupButton.disabled = false;
      setAuthStatus(language().loginError, true);
    }
  }
  loginButton.addEventListener("click", () => startLogin(false));
  signupButton.addEventListener("click", () => startLogin(true));
  logoutButton.addEventListener("click", async () => {
    if (!client) return;
    logoutButton.disabled = true;
    try { await client.logout({ logoutParams: { returnTo: callbackUri } }); }
    catch { logoutButton.disabled = false; setAuthStatus(language().apiError, true); }
  });
  profileForm.addEventListener("submit", async event => {
    event.preventDefault();
    const pseudonym = profileInput.value.normalize("NFC").trim();
    if (!/^[\p{L}\p{N}_-]{3,24}$/u.test(pseudonym)) {
      profileStatus.textContent = "Pseudonyme invalide : 3 à 24 lettres, chiffres, _ ou -.";
      profileInput.focus();
      return;
    }
    profileSave.disabled = true;
    profileStatus.textContent = "Enregistrement…";
    try {
      const response = await api("/v1/profile", { method: "PUT", body: JSON.stringify({ pseudonym }) });
      const data = await response.json();
      if (response.status === 409) throw new Error("Ce pseudonyme est déjà utilisé.");
      if (!response.ok || data.ok !== true || !data.profile) throw new Error("Profil impossible à enregistrer.");
      profileReady = true;
      profileStatus.textContent = "Pseudonyme enregistré.";
      updateAuthControls();
      setAuthStatus(language().profileReady);
      await loadHistory();
      applyFilter();
    } catch (error) {
      profileStatus.textContent = error.message || language().apiError;
    } finally {
      profileSave.disabled = false;
    }
  });
  refresh.textContent = language().refresh;
  refresh.addEventListener("click", loadChallenges);
  themeSelect.addEventListener("change", applyFilter);
  const languageObserver = new MutationObserver(() => {
    refresh.textContent = language().refresh;
    updateThemeOptions();
    if (items.length) applyFilter();
    if (ownSubmissions.length) renderHistory();
  });
  languageObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  loadChallenges().then(initializeAuth);
})();
