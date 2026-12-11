/* Client d'identité partagé ZYVERIQ — SDK officiel Logto Browser. */
(() => {
  "use strict";
  const config = window.ZYVERIQ_AUTH_CONFIG || {};
  const SDK_URL = "https://cdn.jsdelivr.net/npm/@logto/browser@3.1.2/+esm";
  window.ZYVERIQ_LOGTO = Object.freeze({
    async createClient() {
      if (!config.endpoint || !config.appId || !config.apiResource || !config.apiBaseUrl) {
        throw new Error("Configuration Logto/API incomplète.");
      }
      const { default: LogtoClient } = await import(SDK_URL);
      const client = new LogtoClient({
        endpoint: config.endpoint,
        appId: config.appId,
        resources: [config.apiResource]
      });
      const callbackUri = window.location.origin + window.location.pathname;
      const params = new URLSearchParams(window.location.search);
      if (params.has("code") || params.has("error")) {
        await client.handleSignInCallback(window.location.href);
        window.history.replaceState({}, document.title, callbackUri);
      }
      return Object.freeze({
        async isAuthenticated() { return Boolean(await client.isAuthenticated()); },
        async getAccessToken() { return client.getAccessToken(config.apiResource); },
        async signIn(mode = "login", redirectUri = callbackUri) {
          return client.signIn({ redirectUri, firstScreen: mode === "signup" ? "register" : "sign_in" });
        },
        async signOut(redirectUri = callbackUri) { return client.signOut(redirectUri); }
      });
    }
  });
})();
