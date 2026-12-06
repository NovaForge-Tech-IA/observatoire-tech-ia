/* Catalogue public et actions communautaires protégées par Auth0. */
(() => {
  "use strict";
  const config = window.ZYVERIQ_AUTH_CONFIG || {};
  const API = (config.apiBaseUrl || "https://zyveriq-api.ahmedgeu1277.workers.dev").replace(/\/$/, "");
  const grid = document.getElementById("zy-club-grid");
  const clubStatus = document.getElementById("zy-club-status");
  const leaderboard = document.getElementById("zy-leaderboard");
  const progressSection = document.getElementById("member-progress-section");
  if (!grid || !clubStatus || !leaderboard) return;

  const loginButton = document.getElementById("clubs-login");
  const signupButton = document.getElementById("clubs-signup");
  const logoutButton = document.getElementById("clubs-logout");
  const authStatus = document.getElementById("clubs-auth-status");
  const profileForm = document.getElementById("club-profile-form");
  const createForm = document.getElementById("club-create-form");
  const proposalForm = document.getElementById("challenge-proposal-form");
  const proposalStatus = document.getElementById("proposal-status");
  const profileStatus = document.getElementById("club-profile-status");
  const createStatus = document.getElementById("club-create-status");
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
  const configReady = Boolean(
    typeof config.domain === "string" && config.domain.trim() &&
    typeof config.clientId === "string" && config.clientId.trim() &&
    typeof config.audience === "string" && config.audience.trim() &&
    /^https:\/\//.test(API)
  );
  let authClient = null;
  let signedIn = false;
  const callbackUri = window.location.origin + window.location.pathname;

  async function api(path, options = {}) {
    if (!authClient) throw new Error("La connexion sécurisée n'est pas initialisée.");
    // Always ask Auth0 for a token: the SDK returns a valid cached token or
    // silently renews it when needed. Never keep a possibly expired token here.
    const accessToken = await authClient.getTokenSilently({
      authorizationParams: { audience: config.audience }
    });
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

  function showAuthenticated(profile) {
    signedIn = true;
    loginButton.hidden = true;
    signupButton.hidden = true;
    logoutButton.hidden = false;
    profileForm.hidden = true;
    createForm.hidden = false;
    if (proposalForm) proposalForm.hidden = false;
    if (progressSection) progressSection.hidden = false;
    setAuthStatus("Connecté avec le pseudonyme « " + profile.pseudonym + " ». Tu peux créer un club ou rejoindre un club ouvert.");
    renderClubs(window.__zyveriqPublicClubs || []);
    loadMemberProgress();
  }

  async function checkProfile() {
    const response = await api("/v1/profile");
    if (response.status === 404) {
      profileForm.hidden = false;
      createForm.hidden = true;
      if (progressSection) progressSection.hidden = true;
      setAuthStatus("Identité vérifiée. Crée un pseudonyme avant de participer.");
      return;
    }
    if (!response.ok) throw new Error("Impossible de charger le profil (HTTP " + response.status + ").");
    const data = await response.json();
    if (!data || data.ok !== true || !data.profile || typeof data.profile.pseudonym !== "string") {
      throw new Error("Réponse de profil invalide.");
    }
    showAuthenticated(data.profile);
  }

  function renderClubs(items) {
    grid.replaceChildren();
    if (!items.length) {
      clubStatus.textContent = "Aucun club public n'est encore créé. Les clubs apparaîtront ici après leur création.";
      return;
    }
    clubStatus.textContent = items.length + " club(s) public(s).";
    for (const club of items) {
      const card = node("article", "zy-club-card");
      card.append(node("h3", "", club.name));
      card.append(node("p", "", club.description || "Aucune description."));
      const meta = node("div", "zy-club-meta");
      meta.append(node("span", "", "Thème : " + club.theme));
      meta.append(node("span", "", Number(club.member_count || 0) + "/" + Number(club.member_limit || 0) + " membres"));
      card.append(meta);
      const collectivePoints = Math.max(0, Number(club.collective_points || 0));
      const milestones = [100, 250, 500];
      const achieved = milestones.filter(value => collectivePoints >= value);
      const nextGoal = milestones.find(value => collectivePoints < value) || null;
      const goal = node("section", "zy-club-goal");
      goal.setAttribute("aria-label", "Objectif collectif du club");
      goal.append(node("strong", "zy-club-goal-title", "Objectif collectif"));
      goal.append(node("span", "zy-club-goal-score", collectivePoints + " points validés ensemble"));
      const goalBar = node("progress", "zy-club-goal-bar");
      goalBar.max = nextGoal || 500;
      goalBar.value = Math.min(collectivePoints, goalBar.max);
      goalBar.setAttribute("aria-label", "Progression de l’objectif collectif");
      goal.append(goalBar);
      const rewardText = nextGoal
        ? "Prochaine récompense symbolique : " + nextGoal + " points (" + Math.max(0, nextGoal - collectivePoints) + " restants)."
        : "Tous les paliers collectifs sont atteints : 100, 250 et 500 points.";
      goal.append(node("p", "zy-club-goal-note", rewardText));
      const rewardList = node("ul", "zy-club-goal-rewards");
      for (const [threshold, label] of [[100, "Équipe lancée"], [250, "Équipe soudée"], [500, "Club remarquable"]]) {
        rewardList.append(node("li", achieved.includes(threshold) ? "is-achieved" : "is-locked", (achieved.includes(threshold) ? "✓ " : "○ ") + label + " · " + threshold + " pts"));
      }
      goal.append(rewardList);
      card.append(goal);
      const action = node(signedIn ? "button" : "a", "zy-club-join", signedIn ? "Rejoindre ce club" : "Se connecter pour rejoindre");
      if (signedIn) {
        action.type = "button";
        action.addEventListener("click", async () => {
          action.disabled = true;
          action.textContent = "Adhésion…";
          try {
            const response = await api("/v1/clubs/" + encodeURIComponent(club.id) + "/join", { method: "POST" });
            const result = await response.json();
            if (response.status === 409 && result.error === "already_member") {
              action.textContent = "Déjà membre";
              return;
            }
            if (response.status === 409 && result.error === "club_full_or_unavailable") {
              throw new Error("Ce club est complet ou n'accepte plus de membres.");
            }
            if (!response.ok || result.ok !== true) throw new Error("Adhésion impossible. Réessaie plus tard.");
            action.textContent = "Tu as rejoint ce club";
            action.disabled = true;
            const count = meta.lastElementChild;
            count.textContent = Math.min(Number(club.member_count || 0) + 1, Number(club.member_limit || 50)) + "/" + Number(club.member_limit || 0) + " membres";
          } catch (error) {
            action.disabled = false;
            action.textContent = "Réessayer";
            const note = node("p", "zy-api-error", error.message);
            card.append(note);
          }
        });
      } else {
        action.href = "./compte.html";
      }
      card.append(action);
      grid.append(card);
    }
  }

  async function loadClubs() {
    try {
      const response = await fetch(API + "/v1/clubs?limit=30", {
        headers: { Accept: "application/json" }, cache: "no-store", credentials: "omit"
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (!data || data.ok !== true || !Array.isArray(data.items)) throw new Error("invalid response");
      window.__zyveriqPublicClubs = data.items;
      renderClubs(data.items);
    } catch {
      clubStatus.textContent = "Le catalogue des clubs est momentanément indisponible. Réessaie plus tard.";
      clubStatus.classList.add("zy-api-error");
    }
  }

  async function loadLeaderboard() {
    try {
      const response = await fetch(API + "/v1/leaderboard?limit=20", {
        headers: { Accept: "application/json" }, cache: "no-store", credentials: "omit"
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (!data || data.ok !== true || !Array.isArray(data.items)) throw new Error("invalid response");
      leaderboard.replaceChildren();
      if (!data.items.length) {
        leaderboard.append(node("span", "", "—"));
        leaderboard.append(node("strong", "", "Aucun membre classé pour le moment"));
        leaderboard.append(node("p", "", "Le classement apparaîtra lorsque des comptes actifs auront gagné des points validés."));
        return;
      }
      const list = node("ol", "zy-leaderboard-list");
      for (const item of data.items) {
        const row = node("li", "zy-leaderboard-row");
        row.append(node("span", "zy-leaderboard-rank", "#" + Number(item.rank)));
        row.append(node("strong", "", item.pseudonym));
        row.append(node("span", "zy-leaderboard-points", Number(item.points) + " pts"));
        list.append(row);
      }
      leaderboard.append(list);
    } catch {
      leaderboard.replaceChildren(node("strong", "zy-api-error", "Classement momentanément indisponible"));
      leaderboard.append(node("p", "", "Aucune donnée privée n'est affichée. Réessaie plus tard."));
    }
  }

  async function loadMemberProgress() {
    if (!signedIn || !progressSection) return;
    const status = document.getElementById("member-progress-status");
    status.textContent = "Chargement de ta progression…";
    try {
      const response = await api("/v1/me/progress");
      const data = await response.json();
      if (response.status === 403 && data.error === "profile_required") {
        progressSection.hidden = true;
        setAuthStatus("Crée un pseudonyme pour activer ton espace de progression.");
        return;
      }
      if (!response.ok || data.ok !== true || !data.progress) {
        throw new Error("progress_unavailable");
      }
      const p = data.progress;
      document.getElementById("member-progress-points").textContent = Number(p.points) + " pts";
      document.getElementById("member-progress-rank").textContent = "#" + Number(p.rank);
      document.getElementById("member-progress-approved").textContent = Number(p.approved_count);
      document.getElementById("member-progress-pending").textContent = Number(p.pending_count);
      document.getElementById("member-progress-division").textContent = p.division.name;
      document.getElementById("member-progress-percent").textContent = Number(p.progress_percent) + " %";
      const progressBar = document.getElementById("member-progress-bar");
      progressBar.value = Number(p.progress_percent);
      progressBar.setAttribute("aria-valuetext", Number(p.progress_percent) + " % vers la division suivante");
      const badgeDefinitions = [
        { key: "first-challenge", title: "Premier pas", description: "Faire valider un premier défi.", unlocked: Number(p.approved_count) >= 1 },
        { key: "regular", title: "Régulier", description: "Faire valider 3 défis.", unlocked: Number(p.approved_count) >= 3 },
        { key: "pillar", title: "Pilier", description: "Faire valider 5 défis.", unlocked: Number(p.approved_count) >= 5 },
        { key: "centurion", title: "Centurion", description: "Atteindre 100 points validés.", unlocked: Number(p.points) >= 100 },
        { key: "master", title: "Maître des défis", description: "Atteindre 200 points validés.", unlocked: Number(p.points) >= 200 }
      ];
      const badgeGrid = document.getElementById("member-badges");
      badgeGrid.replaceChildren();
      for (const badge of badgeDefinitions) {
        const card = node("article", "zy-badge-card" + (badge.unlocked ? " is-unlocked" : " is-locked"));
        card.dataset.badge = badge.key;
        card.append(node("span", "zy-badge-symbol", badge.unlocked ? "✓" : "·"));
        card.append(node("strong", "", badge.title));
        card.append(node("p", "", badge.description));
        card.append(node("span", "zy-badge-state", badge.unlocked ? "Débloqué" : "À débloquer"));
        badgeGrid.append(card);
      }
      const next = document.getElementById("member-progress-next");
      next.textContent = p.next_division
        ? "Encore " + Number(p.points_to_next) + " points pour atteindre " + p.next_division.name +
          " (" + Number(p.next_division.min_points) + " points)."
        : "Tu as atteint la division Maître. Ta progression continue dans le classement.";
      for (const card of document.querySelectorAll(".zy-division-card")) {
        const current = card.dataset.rank === p.division.key;
        card.classList.toggle("is-current", current);
        const label = card.querySelector(".zy-rank-state");
        if (label) label.textContent = current ? "Division actuelle" : "Dès " + Number(card.dataset.minPoints) + " points";
      }
      status.textContent = "Progression de " + p.pseudonym + " mise à jour. Seuls les défis approuvés rapportent des points.";
    } catch {
      status.textContent = "Ta progression est momentanément indisponible. Réessaie plus tard.";
      status.classList.add("zy-api-error");
    }
  }



  if (!configReady || !window.auth0 || typeof window.auth0.createAuth0Client !== "function") {
    setAuthStatus("Connexion non activée : la configuration Auth0 doit être terminée. Le catalogue reste consultable.");
  } else {
    loginButton.disabled = false;
    signupButton.disabled = false;
    (async () => {
      try {
        authClient = await window.auth0.createAuth0Client({
          domain: config.domain,
          clientId: config.clientId,
          authorizationParams: { redirect_uri: callbackUri, audience: config.audience, scope: "openid profile email" },
          cacheLocation: "memory"
        });
        if (window.location.search.includes("code=") && window.location.search.includes("state=")) {
          await authClient.handleRedirectCallback();
          window.history.replaceState({}, document.title, callbackUri);
        }
        if (await authClient.isAuthenticated()) {
          const identity = await api("/v1/me");
          if (!identity.ok) throw new Error("L'API n'a pas confirmé cette identité.");
          await checkProfile();
        } else {
          setAuthStatus("Connecte-toi pour créer un club ou rejoindre un club public.");
        }
      } catch (error) {
        setAuthStatus(error.message || "Connexion indisponible.", true);
      }
    })();
  }

  loginButton.addEventListener("click", async () => {
    if (!authClient) return;
    loginButton.disabled = true;
    try { await authClient.loginWithRedirect({ authorizationParams: { redirect_uri: callbackUri, audience: config.audience } }); }
    catch { loginButton.disabled = false; setAuthStatus("Impossible de démarrer la connexion.", true); }
  });
  signupButton.addEventListener("click", async () => {
    if (!authClient) return;
    signupButton.disabled = true;
    try { await authClient.loginWithRedirect({ authorizationParams: { redirect_uri: callbackUri, audience: config.audience, screen_hint: "signup" } }); }
    catch { signupButton.disabled = false; setAuthStatus("Impossible de démarrer l'inscription.", true); }
  });
  logoutButton.addEventListener("click", async () => {
    if (authClient) await authClient.logout({ logoutParams: { returnTo: callbackUri } });
  });

  profileForm.addEventListener("submit", async event => {
    event.preventDefault();
    const pseudonym = document.getElementById("club-pseudonym").value.normalize("NFC").trim();
    if (!/^[\p{L}\p{N}_-]{3,24}$/u.test(pseudonym)) {
      profileStatus.textContent = "Pseudonyme invalide : 3 à 24 lettres, chiffres, _ ou -.";
      return;
    }
    const button = profileForm.querySelector("button");
    button.disabled = true;
    profileStatus.textContent = "Enregistrement…";
    try {
      const response = await api("/v1/profile", { method: "PUT", body: JSON.stringify({ pseudonym }) });
      const data = await response.json();
      if (response.status === 409) throw new Error("Ce pseudonyme est déjà utilisé.");
      if (!response.ok || !data.ok || !data.profile) throw new Error("Impossible d'enregistrer le profil.");
      showAuthenticated(data.profile);
    } catch (error) { profileStatus.textContent = error.message; }
    finally { button.disabled = false; }
  });

  createForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = createForm.querySelector("button[type=submit]");
    button.disabled = true;
    createStatus.textContent = "Création du club…";
    const payload = {
      name: document.getElementById("club-name").value.normalize("NFC").trim(),
      description: document.getElementById("club-description").value.trim(),
      theme: document.getElementById("club-theme").value.trim().toLowerCase(),
      member_limit: Number(document.getElementById("club-member-limit").value)
    };
    try {
      const response = await api("/v1/clubs", { method: "POST", body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok || !data.ok || !data.club) throw new Error(response.status === 400 ? "Vérifie les champs du club." : "La création du club a échoué.");
      createStatus.textContent = "Club créé. Il est maintenant visible dans le catalogue public.";
      window.__zyveriqPublicClubs = [data.club, ...(window.__zyveriqPublicClubs || [])];
      renderClubs(window.__zyveriqPublicClubs);
      createForm.reset();
    } catch (error) { createStatus.textContent = error.message; }
    finally { button.disabled = false; }
  });


  if (proposalForm) proposalForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = proposalForm.querySelector("button[type=submit]");
    button.disabled = true;
    proposalStatus.textContent = "Envoi pour validation…";
    const payload = {
      title: document.getElementById("proposal-title").value.normalize("NFC").trim(),
      description: document.getElementById("proposal-description").value.normalize("NFC").trim(),
      theme: document.getElementById("proposal-theme").value.trim().toLowerCase(),
      difficulty: document.getElementById("proposal-difficulty").value
    };
    try {
      const response = await api("/v1/challenge-proposals", { method: "POST", body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok || data.ok !== true || !data.proposal) {
        throw new Error(response.status === 400 ? "Vérifie le titre, la description, le thème et la difficulté." : "La proposition n’a pas pu être envoyée.");
      }
      proposalStatus.textContent = "Proposition envoyée. Elle restera privée jusqu’à sa validation par un modérateur.";
      proposalForm.reset();
    } catch (error) {
      proposalStatus.textContent = error.message || "Envoi impossible. Réessaie.";
    } finally { button.disabled = false; }
  });

  loadClubs();
  loadLeaderboard();
})();
