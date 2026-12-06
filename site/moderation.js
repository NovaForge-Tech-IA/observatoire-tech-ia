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
  const proposalSection = document.getElementById("challenge-proposal-section");
  const proposalStatus = document.getElementById("proposal-queue-status");
  const proposalQueue = document.getElementById("proposal-queue");
  const proposalRefresh = document.getElementById("proposal-refresh");
  if (!login || !logout || !authStatus || !queueSection || !queueStatus || !queue || !refresh || !proposalSection || !proposalStatus || !proposalQueue || !proposalRefresh) return;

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
    proposalQueue.replaceChildren();
    proposalSection.hidden = true;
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

  async function loadProposalQueue() {
    if (!authorized) return;
    proposalRefresh.disabled = true;
    proposalStatus.textContent = "Chargement des propositions…";
    proposalQueue.replaceChildren();
    try {
      const response = await api("/v1/moderation/challenge-proposals");
      const data = await response.json();
      if (response.status === 403) {
        authorized = false;
        clearQueue();
        message("Ce compte n’a pas de rôle de modération.", true);
        return;
      }
      if (!response.ok || data.ok !== true || !Array.isArray(data.items)) throw new Error("proposal_queue_unavailable");
      proposalSection.hidden = false;
      if (!data.items.length) {
        proposalStatus.textContent = "Aucune proposition en attente.";
        return;
      }
      proposalStatus.textContent = data.items.length + " proposition(s) à examiner.";
      for (const item of data.items) {
        const card = document.createElement("article");
        card.className = "zy-moderation-card";
        const title = document.createElement("h3");
        title.textContent = item.title || "Défi proposé";
        const proposer = document.createElement("p");
        proposer.textContent = "Proposé par : " + (item.proposer || "Membre");
        const description = document.createElement("p");
        description.className = "zy-moderation-text";
        description.textContent = item.description || "";
        const meta = document.createElement("p");
        meta.textContent = "Thème : " + item.theme + " · Difficulté : " + item.difficulty + " · Récompense prévue : 20 points";
        const actions = document.createElement("div");
        actions.className = "zy-moderation-actions";
        const approve = document.createElement("button");
        approve.type = "button";
        approve.textContent = "Approuver et publier";
        const reject = document.createElement("button");
        reject.type = "button";
        reject.className = "zy-moderation-reject";
        reject.textContent = "Refuser";
        const status = document.createElement("p");
        status.setAttribute("role", "status");
        const review = async decision => {
          if (!window.confirm(decision === "approved" ? "Publier ce défi pendant 30 jours avec 20 points ?" : "Refuser cette proposition ?")) return;
          approve.disabled = true;
          reject.disabled = true;
          status.textContent = "Enregistrement…";
          try {
            const result = await api("/v1/moderation/challenge-proposals/" + encodeURIComponent(item.id) + "/review", {
              method: "POST", body: JSON.stringify({ status: decision })
            });
            const payload = await result.json();
            if (result.status === 409) throw new Error("Cette proposition a déjà été examinée.");
            if (!result.ok || payload.ok !== true) throw new Error("Décision impossible.");
            status.textContent = decision === "approved"
              ? "Défi publié pour 30 jours. Il est visible dans le catalogue."
              : "Proposition refusée. Aucun défi publié.";
            await loadProposalQueue();
          } catch (error) {
            status.textContent = error.message || "Impossible d’enregistrer la décision.";
            approve.disabled = false;
            reject.disabled = false;
          }
        };
        approve.addEventListener("click", () => review("approved"));
        reject.addEventListener("click", () => review("rejected"));
        actions.append(approve, reject);
        card.append(title, proposer, description, meta, actions, status);
        proposalQueue.append(card);
      }
    } catch {
      proposalStatus.textContent = "Les propositions sont momentanément indisponibles.";
    } finally { proposalRefresh.disabled = false; }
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
      await loadProposalQueue();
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
  refresh.addEventListener("click", () => { loadQueue(); loadProposalQueue(); });
  proposalRefresh.addEventListener("click", loadProposalQueue);
  initialize();
})();
