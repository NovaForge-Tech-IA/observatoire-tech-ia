/* Catalogue public Zyveriq : aucune donnée de compte n'est demandée ici. */
(() => {
  "use strict";
  const API = "https://zyveriq-api.ahmedgeu1277.workers.dev";
  const grid = document.getElementById("zy-club-grid");
  const clubStatus = document.getElementById("zy-club-status");
  const leaderboard = document.getElementById("zy-leaderboard");
  if (!grid || !clubStatus || !leaderboard) return;

  const node = (tag, className, value) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined) element.textContent = String(value);
    return element;
  };

  async function loadClubs() {
    try {
      const response = await fetch(API + "/v1/clubs?limit=30", {
        headers: { Accept: "application/json" }, cache: "no-store", credentials: "omit"
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();
      if (!data || data.ok !== true || !Array.isArray(data.items)) throw new Error("invalid response");
      grid.replaceChildren();
      if (!data.items.length) {
        clubStatus.textContent = "Aucun club public n'est encore créé. Les clubs apparaîtront ici après leur création.";
        return;
      }
      clubStatus.textContent = data.count + " club(s) public(s).";
      for (const club of data.items) {
        const card = node("article", "zy-club-card");
        card.append(node("h3", "", club.name));
        card.append(node("p", "", club.description || "Aucune description."));
        const meta = node("div", "zy-club-meta");
        meta.append(node("span", "", "Thème : " + club.theme));
        meta.append(node("span", "", Number(club.member_count || 0) + "/" + Number(club.member_limit || 0) + " membres"));
        card.append(meta);
        const join = node("a", "zy-club-join", "Se connecter pour rejoindre");
        join.href = "./compte.html";
        card.append(join);
        grid.append(card);
      }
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

  loadClubs();
  loadLeaderboard();
})();
