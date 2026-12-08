/* Accès obligatoire au compte Zyveriq : aucune page applicative sans session Logto. */
const localE2E = location.hostname === "127.0.0.1" && location.port === "4173";
if (!localE2E) {
  const { default: LogtoClient } = await import("https://cdn.jsdelivr.net/npm/@logto/browser@3.1.2/+esm");
  const client = new LogtoClient({
    endpoint: "https://1669gw.logto.app",
    appId: "qq99i86exo8gmfriu34r3",
    resources: ["https://zyveriq-api.novaforge-tech-ia.workers.dev"]
  }, true);
  const accountPage = new URL("./compte.html", location.href);
  const requestedPath = location.pathname + location.search + location.hash;
  try {
    if (!(await client.isAuthenticated())) {
      sessionStorage.setItem("zyveriq:returnTo", requestedPath);
      accountPage.searchParams.set("returnTo", requestedPath);
      location.replace(accountPage.href);
    }
  } catch (error) {
    console.error("Zyveriq account gate unavailable", error);
    sessionStorage.setItem("zyveriq:returnTo", requestedPath);
    accountPage.searchParams.set("returnTo", requestedPath);
    accountPage.searchParams.set("authError", "unavailable");
    location.replace(accountPage.href);
  }
}
