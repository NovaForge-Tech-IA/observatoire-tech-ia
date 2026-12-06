/* ZYVERIQ — Auth0 SPA. Aucun mot de passe n'est manipulé par ce site. */
(() => {
  "use strict";
  const config = window.ZYVERIQ_AUTH_CONFIG || {};
  const loginButton = document.getElementById("auth-login");
  const signupButton = document.getElementById("auth-signup");
  const logoutButton = document.getElementById("auth-logout");
  const status = document.getElementById("auth-status");
  const userLabel = document.getElementById("auth-user");
  const pill = document.getElementById("account-pill");
  const heading = document.getElementById("account-status-title");
  const message = document.getElementById("account-status-message");
  if (!loginButton || !signupButton || !status) return;

  const setStatus = (text, error = false) => {
    status.textContent = text;
    if (error) status.setAttribute("role", "alert");
    else status.setAttribute("role", "status");
  };
  const ready = Boolean(
    typeof config.domain === "string" && config.domain.trim() &&
    typeof config.clientId === "string" && config.clientId.trim() &&
    typeof config.audience === "string" && config.audience.trim() &&
    typeof config.apiBaseUrl === "string" && /^https:\/\//.test(config.apiBaseUrl)
  );
  if (!ready) {
    pill.textContent = "Configuration requise";
    heading.textContent = "Connexion sécurisée en préparation";
    message.textContent = "Les boutons resteront désactivés tant que le domaine, le Client ID et l'audience Auth0 ne sont pas configurés. Aucun identifiant n'est collecté.";
    setStatus("Connexion non activée : configuration Auth0 manquante.");
    return;
  }

  let client;
  const callbackUri = window.location.origin + window.location.pathname;
  const apiBase = config.apiBaseUrl.replace(/\/$/, "");
  const setSignedIn = (user) => {
    pill.textContent = "Session Auth0 active";
    heading.textContent = "Tu es connecté";
    message.textContent = "Ton identité a été confirmée par le fournisseur. Les fonctions communautaires ne sont pas encore ouvertes.";
    userLabel.textContent = user && (user.name || user.email) ? (user.name || user.email) : "Compte authentifié";
    loginButton.hidden = true;
    signupButton.hidden = true;
    logoutButton.hidden = false;
  };
  const setSignedOut = () => {
    pill.textContent = "Prêt à se connecter";
    heading.textContent = "Connexion sécurisée";
    message.textContent = "Choisis une méthode sur la page sécurisée Auth0. Google, Microsoft, Apple (après activation) et e-mail dépendent de la configuration du tenant.";
    userLabel.textContent = "";
    loginButton.hidden = false;
    signupButton.hidden = false;
    logoutButton.hidden = true;
  };

  (async () => {
    try {
      if (!window.auth0 || typeof window.auth0.createAuth0Client !== "function") {
        throw new Error("Le composant de connexion Auth0 n'a pas pu être chargé.");
      }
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

      const authenticated = await client.isAuthenticated();
      if (!authenticated) {
        setSignedOut();
        loginButton.disabled = false;
        signupButton.disabled = false;
        setStatus("Prêt. L'authentification sera effectuée sur Auth0.");
        return;
      }

      const token = await client.getTokenSilently({
        authorizationParams: { audience: config.audience }
      });
      const response = await fetch(apiBase + "/v1/me", {
        method: "GET",
        headers: { Authorization: "Bearer " + token, Accept: "application/json" },
        cache: "no-store",
        credentials: "omit"
      });
      if (!response.ok) throw new Error("L'API ZYVERIQ n'a pas confirmé cette identité. Réessaie après configuration du Worker.");
      const identity = await response.json();
      if (!identity || identity.ok !== true || identity.authenticated !== true || typeof identity.subject !== "string") {
        throw new Error("Réponse d'identité invalide.");
      }
      setSignedIn(await client.getUser());
      setStatus("Identité vérifiée par l'API ZYVERIQ. Aucun rôle communautaire n'est accordé automatiquement.");
    } catch (error) {
      setStatus(error && error.message ? error.message : "Connexion indisponible. Réessaie plus tard.", true);
      loginButton.disabled = true;
      signupButton.disabled = true;
    }
  })();

  loginButton.addEventListener("click", async () => {
    if (!client) return;
    loginButton.disabled = true;
    try {
      await client.loginWithRedirect({ authorizationParams: { redirect_uri: callbackUri, audience: config.audience } });
    } catch (error) {
      setStatus("Impossible de démarrer la connexion. Réessaie plus tard.", true);
      loginButton.disabled = false;
    }
  });

  signupButton.addEventListener("click", async () => {
    if (!client) return;
    signupButton.disabled = true;
    try {
      await client.loginWithRedirect({ authorizationParams: { redirect_uri: callbackUri, audience: config.audience, screen_hint: "signup" } });
    } catch (error) {
      setStatus("Impossible de démarrer l'inscription. Réessaie plus tard.", true);
      signupButton.disabled = false;
    }
  });

  logoutButton.addEventListener("click", async () => {
    if (!client) return;
    logoutButton.disabled = true;
    try {
      await client.logout({ logoutParams: { returnTo: callbackUri } });
    } catch (error) {
      setStatus("Impossible de terminer la déconnexion.", true);
      logoutButton.disabled = false;
    }
  });
})();
