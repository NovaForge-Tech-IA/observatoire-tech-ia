/* ZYVERIQ — file de modération protégée par rôle serveur. */
(() => {
  "use strict";
  const config = window.ZYVERIQ_AUTH_CONFIG || {};
  const API = (config.apiBaseUrl || "https://zyveriq-api.ahmedgeu1277.workers.dev").replace(/\/$/, "");
  const login = document.getElementById("moderation-login");
  const logout = document.getElementById("moderation-logout");
  const authStatus = document.getElementById("moderation-auth-status");
  const queueSection = document.getElementById("moderation-queue-section");
  const queueStatus = document.getElementById("moderation-queue-status");
  const queue = document.getElementById("moderation-queue");
  const refresh = document.getElementById("moderation-refresh");
  if (!login || !logout || !authStatus || !queueSection || !queueStatus || !queue || !refresh) return;

  const callbackUri = window.location.origin + window.location.pathname;
  const configReady = Boolean(
    typeof config.domain === "string" && config.domain.trim() &&
    typeof config.clientId === "string" && config.clientId.trim() &&
    typeof config.audience === "string" && config.audience.trim() &&
    /^https:\/\//.test(API)
  );
  let client = null;
  let authorized = false;

  function message(value, error = false) {
    authStatus.textContent = value;
    authStatus.setAttribute("role", error ? "alert" : "status");
  }
  function clearQueue() {
    queue.replaceChildren();
    queueSection.hidden = true;
  }
  async function api(path, options = {}) {
    const token = await client.getTokenSilently({
      authorizationParams: { audience: config.audience }
    });
    return fetch(API + path, {
      ...options,
      headers: {
        Accept: "application/json",
        Authorization: "Bearer " + token,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      },
      cache: "no-store",
      credentials: "omit"
    });
  }
  function createSubmissionCard(item) {
    const card = document.createElement("article");
    card.className = "zy-moderation-card";
    const title = document.createElement("h3");
    title.textContent = item.challenge_title || "Défi";
    const participant = document.createElement("p");
    participant.className = "zy-moderation-participant";
    participant.textContent = "Participant : " + (item.participant || "Pseudonyme indisponible");
    const submitted = document.createElement("p");
    submitted.className = "zy-moderation-date";
    submitted.textContent = item.submitted_at ? new Date(item.submitted_at).toLocaleString() : "";
    const content = document.createElement("p");
    content.className = "zy-moderation-text";
    content.textContent = item.submission_text || "";
    const actions = document.createElement("div");
    actions.className = "zy-moderation-actions";
    const approve = document.createElement("button");
    approve.type = "button";
    approve.textContent = "Approuver";
    const reject = document.createElement("button");
    reject.type = "button";
    reject.className = "zy-moderation-reject";
    reject.textContent = "Refuser";
    const feedback = document.createElement("p");
    feedback.className = "zy-moderation-feedback";
    feedback.setAttribute("role", "status");
    const review = async decision => {
      const verb = decision === "approved" ? "approuver" : "refuser";
      if (!window.confirm("Confirmer : " + verb + " cette participation ?")) return;
      approve.disabled = true;
      reject.disabled = true;
      feedback.textContent = "Enregistrement de la décision…";
      try {
        const response = await api("/v1/moderation/submissions/" + encodeURIComponent(item.id) + "/review", {
          method: "POST",
          body: JSON.stringify({ status: decision })
        });
        const data = await response.json();
        if (response.status === 409) {
          feedback.textContent = "Cette participation a déjà été examinée ou n’existe plus.";
          await loadQueue();
          return;
        }
        if (!response.ok || data.ok !== true || !data.submission) {
          throw new Error("review_failed");
        }
        const decisionMessage = decision === "approved"
          ? "Participation approuvée · " + Number(data.submission.awarded_points || 0) + " points attribués."
          : "Participation refusée · aucun point attribué.";
        feedback.textContent = decisionMessage;
        await loadQueue();
        queueStatus.textContent = decisionMessage;
      } catch {
        feedback.textContent = "La décision n’a pas pu être enregistrée. Réessaie.";
        approve.disabled = false;
        reject.disabled = false;
      }
    };
    approve.addEventListener("click", () => review("approved"));
    reject.addEventListener("click", () => review("rejected"));
    actions.append(approve, reject);
    card.append(title, participant, submitted, content, actions, feedback);
    return card;
  }
  async function loadQueue() {
    if (!authorized) return;
    refresh.disabled = true;
    queueStatus.textContent = "Chargement de la file…";
    queue.replaceChildren();
    try {
      const response = await api("/v1/moderation/submissions");
      const data = await response.json();
      if (response.status === 403) {
        authorized = false;
        clearQueue();
        message("Ce compte n’a pas de rôle de modération. Aucun contenu n’a été affiché.", true);
        return;
      }
      if (!response.ok || data.ok !== true || !Array.isArray(data.items)) {
        throw new Error("queue_unavailable");
      }
      queueSection.hidden = false;
      if (!data.items.length) {
        queueStatus.textContent = "Aucune participation en attente.";
      } else {
        queueStatus.textContent = data.items.length + " participation(s) à examiner.";
        for (const item of data.items) {
          if (item && typeof item.id === "string") queue.append(createSubmissionCard(item));
        }
      }
    } catch {
      queueStatus.textContent = "La file de modération est indisponible. Réessaie.";
    } finally {
      refresh.disabled = false;
    }
  }
  async function initialize() {
    if (!configReady || !window.auth0 || typeof window.auth0.createAuth0Client !== "function") {
      login.disabled = true;
      message("La connexion sécurisée n’est pas encore configurée.");
      return;
    }
    try {
      client = await window.auth0.createAuth0Client({
        domain: config.domain,
        clientId: config.clientId,
        authorizationParams: {
          redirect_uri: callbackUri,
          audience: config.audience,
          scope: "openid profile email"
        },
        cacheLocation: "memory"
      });
      if (window.location.search.includes("code=") && window.location.search.includes("state=")) {
        await client.handleRedirectCallback();
        window.history.replaceState({}, document.title, callbackUri);
      }
      const signedIn = await client.isAuthenticated();
      if (!signedIn) {
        login.disabled = false;
        message("Connecte-toi avec ton compte de modération.");
        return;
      }
      login.hidden = true;
      logout.hidden = false;
      const identity = await api("/v1/me");
      const identityData = await identity.json();
      if (!identity.ok || identityData.ok !== true || identityData.authenticated !== true) {
        throw new Error("identity_unverified");
      }
      authorized = true;
      message("Identité vérifiée. Vérification du rôle de modération…");
      await loadQueue();
      if (authorized) message("Compte connecté. Les actions sont vérifiées par le serveur.");
    } catch {
      authorized = false;
      clearQueue();
      login.disabled = true;
      message("Connexion ou vérification impossible. Réessaie plus tard.", true);
    }
  }
  login.addEventListener("click", async () => {
    if (!client) return;
    login.disabled = true;
    try {
      await client.loginWithRedirect({
        authorizationParams: { redirect_uri: callbackUri, audience: config.audience }
      });
    } catch {
      login.disabled = false;
      message("Impossible de démarrer la connexion.", true);
    }
  });
  logout.addEventListener("click", async () => {
    if (!client) return;
    logout.disabled = true;
    try {
      await client.logout({ logoutParams: { returnTo: callbackUri } });
    } catch {
      logout.disabled = false;
      message("Déconnexion impossible. Réessaie.", true);
    }
  });
  refresh.addEventListener("click", loadQueue);
  initialize();
})();
