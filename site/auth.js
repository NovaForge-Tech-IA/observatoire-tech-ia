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
  const profileForm = document.getElementById("profile-form");
  const profileInput = document.getElementById("profile-pseudonym");
  const profileSave = document.getElementById("profile-save");
  const profileStatus = document.getElementById("profile-status");
  if (!loginButton || !signupButton || !status) return;

  const setStatus = (text, error = false) => {
    status.textContent = text;
    status.setAttribute("role", error ? "alert" : "status");
  };
  const setProfileStatus = (text, error = false) => {
    profileStatus.textContent = text;
    profileStatus.setAttribute("role", error ? "alert" : "status");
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
  const apiRequest = async (path, options = {}) => {
    // Ask Auth0 for a valid token on every API call. The SDK reuses a valid
    // cached token or silently renews it; never retain an expired token here.
    const accessToken = await client.getTokenSilently({
      authorizationParams: { audience: config.audience }
    });
    return fetch(apiBase + path, {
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
  };
  const setSignedIn = () => {
    loginButton.hidden = true;
    signupButton.hidden = true;
    logoutButton.hidden = false;
  };
  const showProfile = (profile) => {
    profileForm.hidden = true;
    userLabel.textContent = "Pseudonyme : " + profile.pseudonym;
    pill.textContent = "Compte authentifié";
    heading.textContent = "Ton profil est prêt";
    message.textContent = "Ton pseudonyme est enregistré. Tu peux accéder aux espaces communautaires depuis la navigation du site.";
  };
  const setSignedOut = () => {
    pill.textContent = "Prêt à se connecter";
    heading.textContent = "Connexion sécurisée";
    message.textContent = "Choisis une méthode sur la page sécurisée Auth0. Google, Microsoft, Apple (après activation) et e-mail dépendent de la configuration du tenant.";
    userLabel.textContent = "";
    loginButton.hidden = false;
    signupButton.hidden = false;
    logoutButton.hidden = true;
    profileForm.hidden = true;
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

      if (!await client.isAuthenticated()) {
        setSignedOut();
        loginButton.disabled = false;
        signupButton.disabled = false;
        setStatus("Prêt. L'authentification sera effectuée sur Auth0.");
        return;
      }

      const identityResponse = await apiRequest("/v1/me");
      if (!identityResponse.ok) throw new Error("L'API ZYVERIQ n'a pas confirmé cette identité. Réessaie après configuration du Worker.");
      const identity = await identityResponse.json();
      if (!identity || identity.ok !== true || identity.authenticated !== true || typeof identity.subject !== "string") {
        throw new Error("Réponse d'identité invalide.");
      }

      setSignedIn();
      const profileResponse = await apiRequest("/v1/profile");
      if (profileResponse.status === 404) {
        profileForm.hidden = false;
        pill.textContent = "Profil à créer";
        heading.textContent = "Choisis ton pseudonyme";
        message.textContent = "Ton identité est vérifiée. Choisis maintenant un pseudonyme public pour créer ton profil ZYVERIQ.";
        setStatus("Connexion vérifiée. Il reste à créer ton profil.");
        return;
      }
      if (!profileResponse.ok) throw new Error("Impossible de charger ton profil. Réessaie plus tard.");
      const profileData = await profileResponse.json();
      if (!profileData || profileData.ok !== true || !profileData.profile || typeof profileData.profile.pseudonym !== "string") {
        throw new Error("Réponse de profil invalide.");
      }
      showProfile(profileData.profile);
      setStatus("Identité vérifiée et profil chargé. Aucun rôle de modération n'est accordé automatiquement.");
    } catch (error) {
      setStatus(error && error.message ? error.message : "Connexion indisponible. Réessaie plus tard.", true);
      loginButton.disabled = true;
      signupButton.disabled = true;
    }
  })();

  profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const pseudonym = profileInput.value.normalize("NFC").trim();
    if (!/^[\p{L}\p{N}_-]{3,24}$/u.test(pseudonym)) {
      setProfileStatus("Choisis un pseudonyme de 3 à 24 caractères : lettres, chiffres, _ ou -.", true);
      profileInput.focus();
      return;
    }
    profileSave.disabled = true;
    setProfileStatus("Enregistrement en cours…");
    try {
      const response = await apiRequest("/v1/profile", {
        method: "PUT",
        body: JSON.stringify({ pseudonym })
      });
      const result = await response.json();
      if (response.status === 409) throw new Error("Ce pseudonyme est déjà utilisé. Choisis-en un autre.");
      if (!response.ok || !result || result.ok !== true || !result.profile) {
        throw new Error("Le profil n'a pas pu être enregistré. Réessaie plus tard.");
      }
      showProfile(result.profile);
      setProfileStatus("Pseudonyme enregistré.");
      setStatus("Ton profil est créé. Tu peux maintenant découvrir les défis et les clubs depuis la navigation du site.");
    } catch (error) {
      setProfileStatus(error && error.message ? error.message : "Erreur lors de l'enregistrement.", true);
    } finally {
      profileSave.disabled = false;
    }
  });

  loginButton.addEventListener("click", async () => {
    if (!client) return;
    loginButton.disabled = true;
    try {
      await client.loginWithRedirect({ authorizationParams: { redirect_uri: callbackUri, audience: config.audience } });
    } catch {
      setStatus("Impossible de démarrer la connexion. Réessaie plus tard.", true);
      loginButton.disabled = false;
    }
  });

  signupButton.addEventListener("click", async () => {
    if (!client) return;
    signupButton.disabled = true;
    try {
      await client.loginWithRedirect({ authorizationParams: { redirect_uri: callbackUri, audience: config.audience, screen_hint: "signup" } });
    } catch {
      setStatus("Impossible de démarrer l'inscription. Réessaie plus tard.", true);
      signupButton.disabled = false;
    }
  });

  logoutButton.addEventListener("click", async () => {
    if (!client) return;
    logoutButton.disabled = true;
    try {
      await client.logout({ logoutParams: { returnTo: callbackUri } });
    } catch {
      setStatus("Impossible de terminer la déconnexion.", true);
      logoutButton.disabled = false;
    }
  });
})();
