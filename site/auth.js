/* ZYVERIQ — authentification via le SDK officiel Logto Browser. */
import LogtoClient from "https://cdn.jsdelivr.net/npm/@logto/browser@3.1.2/+esm";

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

  if (!loginButton || !signupButton || !logoutButton || !status) return;

  const setStatus = (text, error = false) => {
    status.textContent = text;
    status.setAttribute("role", error ? "alert" : "status");
  };

  const endpoint = typeof config.endpoint === "string" ? config.endpoint.trim() : "";
  const appId = typeof config.appId === "string" ? config.appId.trim() : "";
  const redirectUri = new URL("./compte.html", window.location.href).href;

  const setSignedOut = () => {
    pill.textContent = "Prêt à se connecter";
    heading.textContent = "Connexion sécurisée avec Logto";
    message.textContent = "La connexion et la création de compte sont gérées sur la page sécurisée Logto. Les méthodes disponibles dépendent des fournisseurs activés dans ton espace Logto.";
    userLabel.textContent = "";
    loginButton.hidden = false;
    signupButton.hidden = false;
    logoutButton.hidden = true;
    loginButton.disabled = false;
    signupButton.disabled = false;
  };

  const setSignedIn = (claims) => {
    pill.textContent = "Session Logto active";
    heading.textContent = "Tu es connecté";
    message.textContent = "Ton identité est reconnue par Logto. Les fonctions communautaires et les données du Worker restent verrouillées jusqu'à la configuration et aux tests de l'API.";
    userLabel.textContent = claims?.name || claims?.username || "Compte connecté";
    loginButton.hidden = true;
    signupButton.hidden = true;
    logoutButton.hidden = false;
    logoutButton.disabled = false;
  };

  if (!endpoint || !appId) {
    pill.textContent = "Configuration requise";
    heading.textContent = "Connexion indisponible";
    message.textContent = "La configuration publique Logto est incomplète. Aucun identifiant ne sera collecté sur cette page.";
    setStatus("Configuration Logto manquante.", true);
    return;
  }

  let client;
  let busy = false;

  const setBusy = (value) => {
    busy = value;
    loginButton.disabled = value;
    signupButton.disabled = value;
    logoutButton.disabled = value;
  };

  const start = async () => {
    try {
      client = new LogtoClient({ endpoint, appId });

      const params = new URLSearchParams(window.location.search);
      if (params.has("code") || params.has("error")) {
        await client.handleSignInCallback(window.location.href);
        window.history.replaceState({}, document.title, redirectUri);
      }

      if (client.isAuthenticated) {
        const claims = await client.getIdTokenClaims();
        setSignedIn(claims);
        setStatus("Session Logto active. Les fonctions protégées restent désactivées tant que l'API n'est pas configurée.");
      } else {
        setSignedOut();
        setStatus("Logto est prêt. Tu peux te connecter ou créer un compte.");
      }
    } catch {
      pill.textContent = "Connexion non disponible";
      heading.textContent = "Impossible de vérifier la session";
      message.textContent = "Le service de connexion n'a pas répondu correctement. Réessaie plus tard.";
      setStatus("Erreur de connexion Logto. Aucun accès protégé n'a été accordé.", true);
      loginButton.disabled = true;
      signupButton.disabled = true;
      logoutButton.disabled = true;
    }
  };

  loginButton.addEventListener("click", async () => {
    if (!client || busy) return;
    setBusy(true);
    try {
      await client.signIn(redirectUri);
    } catch {
      setBusy(false);
      setStatus("Impossible de démarrer la connexion. Réessaie plus tard.", true);
    }
  });

  signupButton.addEventListener("click", async () => {
    if (!client || busy) return;
    setBusy(true);
    try {
      await client.signIn(redirectUri, { extraParams: { screen_hint: "register" } });
    } catch {
      setBusy(false);
      setStatus("Impossible de démarrer la création du compte. Réessaie plus tard.", true);
    }
  });

  logoutButton.addEventListener("click", async () => {
    if (!client || busy) return;
    setBusy(true);
    try {
      await client.signOut(redirectUri);
    } catch {
      setBusy(false);
      setStatus("Impossible de terminer la déconnexion. Réessaie plus tard.", true);
    }
  });

  void start();
})();
