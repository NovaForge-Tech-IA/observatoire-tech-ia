#!/usr/bin/env node
/**
 * Parcours synthétiques du site : navigation, affichage mobile et contrôles accessibles.
 * Aucun compte, cookie utilisateur ou secret n'est utilisé.
 */
const { chromium } = require("playwright");

const BASE = process.env.SITE_BASE_URL || "http://127.0.0.1:4173";
const PAGES = ["/site/index.html", "/site/documentaire-test.html", "/site/methode.html", "/site/atelier.html", "/site/compte.html", "/site/clubs.html", "/site/moderation.html"];
const failures = [];

function fail(message) { failures.push(message); }

async function inspectPage(browser, route, viewport) {
  const page = await browser.newPage({ viewport });
  const pageErrors = [];
  let articlesResponseStatus = "non reçue";
  page.on("response", response => {
    if (response.url().endsWith("/articles.json")) articlesResponseStatus = String(response.status());
  });
  page.on("requestfailed", request => {
    if (request.url().endsWith("/articles.json")) {
      articlesResponseStatus = "échec réseau : " + (request.failure()?.errorText || "inconnu");
    }
  });
  page.on("pageerror", error => pageErrors.push(error.stack || error.message));
  page.on("console", message => {
    if (message.type() === "error") {
      const location = message.location()?.url || "URL inconnue";
      pageErrors.push("console: " + message.text() + " [" + location + "]");
    }
  });
  if (route === "/site/index.html") {
    await page.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/challenges?limit=50", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,count:1,items:[{
        id:"public-science-observe",title:"Observer un phénomène",
        description:"Décris une observation et distingue les faits des hypothèses.",
        theme:"science",difficulty:"beginner",points:20
      }]})
    }));
    await page.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/feedback", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,comments:[],rating:{count:0,average:null}})
    }));
  }
  if (route === "/site/clubs.html") {
    await page.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/clubs**", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ ok: true, count: 1, items: [{
        id: "club-test", name: "Atelier IA", description: "Créer ensemble",
        theme: "ai", member_limit: 20, member_count: 4, collective_points: 125
      }] })
    }));
    await page.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/leaderboard**", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ ok: true, count: 1, items: [
        { rank: 1, pseudonym: "NovaTest", points: 75 }
      ] })
    }));
  }
  if (route === "/site/clubs.html") {
    // Deuxième parcours isolé : identité Logto simulée, création et adhésion via API.
    const authPage = await browser.newPage({ viewport });
    await authPage.route("**/auth-config.js", route => route.fulfill({
      status: 200, contentType: "application/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: 'window.ZYVERIQ_AUTH_CONFIG = Object.freeze({endpoint:"https://logto.test",appId:"test-client",apiResource:"https://zyveriq-api.ahmedgeu1277.workers.dev",apiBaseUrl:"https://zyveriq-api.ahmedgeu1277.workers.dev"});'
    }));
    await authPage.route("https://cdn.jsdelivr.net/npm/@logto/browser@3.1.2/+esm", route => route.fulfill({
      status: 200, contentType: "application/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: 'export default class LogtoClient { constructor(config){window.__zyveriqLogtoConfig=config;window.__zyveriqTokenRequests=0;this.isAuthenticated=true;} async handleSignInCallback(){} async getAccessToken(resource){if(resource!=="https://zyveriq-api.ahmedgeu1277.workers.dev") throw new Error("wrong_resource");window.__zyveriqTokenRequests++;return "test-token-"+window.__zyveriqTokenRequests;} async signIn(){} async signOut(){} }'
    }));
    await authPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/me", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,authenticated:true,subject:"logto|browser-test"})
    }));
    await authPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/profile", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,profile:{id:"user-test",pseudonym:"NovaTest"}})
    }));
    await authPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/clubs?limit=30", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,count:1,items:[{
        id:"123e4567-e89b-42d3-a456-426614174000",name:"Club test",description:"Un club de test",
        theme:"ai",member_limit:10,member_count:2
      }]})
    }));
    await authPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/leaderboard?limit=20", route => route.fulfill({
      status: 200, contentType: "application/json", body: JSON.stringify({ok:true,count:0,items:[]})
    }));
    await authPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/me/progress", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,progress:{
        pseudonym:"NovaTest",points:55,rank:4,approved_count:2,pending_count:1,
        rejected_count:1,total_submissions:4,
        division:{key:"argent",name:"Argent",min_points:40},
        next_division:{key:"or",name:"Or",min_points:90},
        points_to_next:35,progress_percent:30
      }})
    }));
    let challengeProposalSent = false;
    await authPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/challenge-proposals", async route => {
      if (route.request().method() !== "POST") return route.continue();
      const payload = route.request().postDataJSON();
      if (payload.title !== "Défi collectif test" || payload.theme !== "creation" ||
          payload.difficulty !== "beginner" || !payload.description.includes("prototype")) {
        return route.fulfill({status:400,contentType:"application/json",body:JSON.stringify({ok:false,error:"invalid_challenge_proposal"})});
      }
      challengeProposalSent = true;
      return route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({
        ok:true,proposal:{id:"323e4567-e89b-42d3-a456-426614174000",status:"pending"}
      })});
    });
    await authPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/clubs", async route => {
      if (route.request().method() !== "POST") return route.continue();
      const payload = route.request().postDataJSON();
      if (payload.name !== "Club créé test" || payload.theme !== "ai" || payload.member_limit !== 12) {
        return route.fulfill({status:400,contentType:"application/json",body:JSON.stringify({ok:false,error:"invalid_club"})});
      }
      return route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({
        ok:true,club:{id:"223e4567-e89b-42d3-a456-426614174000",name:payload.name,
          description:payload.description,theme:payload.theme,member_limit:12,member_count:1}
      })});
    });
    await authPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/clubs/*/join", route => route.fulfill({
      status:201,contentType:"application/json",
      body:JSON.stringify({ok:true,joined:true,club_id:"123e4567-e89b-42d3-a456-426614174000"})
    }));
    const authResponse = await authPage.goto(BASE + route, {waitUntil:"domcontentloaded"});
    if (!authResponse || !authResponse.ok()) {
      fail("Clubs : impossible d'ouvrir le parcours Logto simulé.");
    } else {
      await authPage.waitForFunction(() =>
        !document.querySelector("#club-create-form")?.hidden &&
        document.querySelector("#zy-club-grid .zy-club-card button.zy-club-join")
      );
      await authPage.waitForFunction(() =>
        !document.querySelector("#member-progress-section")?.hidden &&
        document.querySelector("#member-progress-division")?.textContent === "Argent"
      );
      if (await authPage.locator("#member-progress-points").textContent() !== "55 pts" ||
          await authPage.locator("#member-progress-rank").textContent() !== "#4" ||
          await authPage.locator("#member-progress-approved").textContent() !== "2" ||
          await authPage.locator("#member-progress-pending").textContent() !== "1" ||
          await authPage.locator("#member-progress-percent").textContent() !== "30 %") {
        fail("Progression : les points, le rang ou les compteurs personnels sont incorrects.");
      }
      if (await authPage.locator("#member-badges .zy-badge-card").count() !== 5 ||
          await authPage.locator('#member-badges [data-badge="first-challenge"].is-unlocked').count() !== 1 ||
          await authPage.locator('#member-badges [data-badge="regular"].is-locked').count() !== 1 ||
          await authPage.locator('#member-badges [data-badge="centurion"].is-locked').count() !== 1) {
        fail("Badges : les récompenses ne correspondent pas aux défis approuvés et aux points validés.");
      }
      if (!(await authPage.locator('.zy-division-card[data-rank="argent"]').evaluate(el => el.classList.contains("is-current")))) {
        fail("Progression : la division actuelle n'est pas mise en évidence.");
      }
      if (!(await authPage.locator("#member-progress-next").textContent()).includes("35 points")) {
        fail("Progression : le nombre de points restant avant la division suivante est incorrect.");
      }
      await authPage.locator("#club-name").fill("Club créé test");
      await authPage.locator("#club-description").fill("Création vérifiée par le test navigateur.");
      await authPage.locator("#club-theme").fill("ai");
      await authPage.locator("#club-member-limit").fill("12");
      await authPage.locator("#club-create-form button[type=submit]").click();
      await authPage.waitForFunction(() => document.querySelector("#club-create-status")?.textContent.includes("Club créé"));
      if (await authPage.locator("#zy-club-grid .zy-club-card h3").allTextContents().then(names => !names.includes("Club créé test"))) {
        fail("Clubs : le club créé n'est pas ajouté au catalogue.");
      }
      await authPage.locator("#zy-club-grid .zy-club-card button.zy-club-join").first().click();
      await authPage.waitForFunction(() => document.querySelector("#zy-club-grid .zy-club-card button.zy-club-join")?.textContent === "Tu as rejoint ce club");
      const tokenRequests = await authPage.evaluate(() => window.__zyveriqTokenRequests);
      if (tokenRequests < 4) {
        fail("Logto : chaque appel API protégé doit demander un jeton valide au SDK, sans réutiliser un ancien jeton en mémoire.");
      }
      if (await authPage.locator("#challenge-proposal-form").isHidden()) {
        fail("Défis : le formulaire de proposition doit apparaître après connexion.");
      } else {
        await authPage.locator("#proposal-title").fill("Défi collectif test");
        await authPage.locator("#proposal-description").fill("Créer un prototype simple et expliquer les étapes de réalisation.");
        await authPage.locator("#proposal-theme").fill("creation");
        await authPage.locator("#proposal-difficulty").selectOption("beginner");
        await authPage.locator("#challenge-proposal-form button[type=submit]").click();
        await authPage.waitForFunction(() => document.querySelector("#proposal-status")?.textContent.includes("restera privée"));
        if (!challengeProposalSent) fail("Défis : la proposition n'a pas été envoyée à l'API.");
      }
    }
    await authPage.close();
  }

  if (["/site/index.html", "/site/compte.html", "/site/clubs.html", "/site/moderation.html"].includes(route)) {
    // Les parcours visiteurs ne doivent jamais contacter le vrai tenant Logto.
    await page.route("**/auth-config.js", route => route.fulfill({
      status: 200, contentType: "application/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: 'window.ZYVERIQ_AUTH_CONFIG = Object.freeze({endpoint:"",appId:"",apiResource:"",apiBaseUrl:""});'
    }));
    await page.route("https://cdn.jsdelivr.net/npm/@logto/browser@3.1.2/+esm", route => route.fulfill({
      status: 200,
      contentType: "application/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: 'export default class LogtoClient { constructor(){this.isAuthenticated=false;} async handleSignInCallback(){} async getAccessToken(){throw new Error("not_authenticated");} async signIn(){} async signOut(){} }'
    }));
  }
  const response = await page.goto(BASE + route, { waitUntil: "domcontentloaded" });
  if (!response || !response.ok()) {
    fail(route + " : chargement HTTP impossible (" + (response ? response.status() : "sans réponse") + ")");
    await page.close();
    return;
  }

  if (route === "/site/clubs.html") {
    await page.waitForFunction(() =>
      document.querySelector("#zy-club-grid .zy-club-card") &&
      document.querySelector("#zy-leaderboard .zy-leaderboard-row")
    );
    if (await page.locator("#zy-club-grid .zy-club-card h3").textContent() !== "Atelier IA") {
      fail("Clubs : le catalogue public n'affiche pas le club reçu par API.");
    }
    if (await page.locator("#zy-club-grid .zy-club-goal-score").textContent() !== "125 points validés ensemble" ||
        await page.locator("#zy-club-grid .zy-club-goal-rewards .is-achieved").count() !== 1 ||
        await page.locator("#zy-club-grid .zy-club-goal-rewards .is-locked").count() !== 2) {
      fail("Clubs : les paliers collectifs ne reflètent pas les points validés du groupe.");
    }
    if (await page.locator("#zy-leaderboard .zy-leaderboard-row").textContent() !== "#1NovaTest75 pts") {
      fail("Clubs : le classement public ne présente pas les pseudonymes et points.");
    }
    if (await page.locator("#zy-club-grid input").count()) {
      fail("Clubs : aucune donnée de compte ne doit être demandée dans le catalogue public.");
    }
    if (!(await page.locator("#club-create-form").isHidden()) ||
        !(await page.locator("#club-profile-form").isHidden())) {
      fail("Clubs : les formulaires privés doivent rester masqués sans authentification.");
    }
    if (!(await page.locator("#clubs-login").isDisabled()) ||
        !(await page.locator("#clubs-signup").isDisabled())) {
      fail("Clubs : les actions Logto doivent rester désactivées tant que la configuration publique est vide.");
    }
    if (!(await page.locator("#member-progress-section").isHidden())) {
      fail("Progression : les statistiques personnelles ne doivent pas être visibles sans connexion.");
    }
    if (await page.locator("#zy-club-grid a.zy-club-join").count() !== 1) {
      fail("Clubs : un visiteur doit recevoir un lien de connexion pour rejoindre un club.");
    }
  }

  const layout = await page.evaluate(() => {
    const offenders = [...document.querySelectorAll("body *")].map(el => {
      const rect = el.getBoundingClientRect();
      const style = getComputedStyle(el);
      return {
        node: el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") +
          (typeof el.className === "string" && el.className ? "." + el.className.trim().replace(/\\s+/g, ".") : ""),
        left: Math.round(rect.left), right: Math.round(rect.right),
        width: Math.round(rect.width), position: style.position,
      };
    }).filter(x => x.right > document.documentElement.clientWidth + 1 || x.left < -1)
      .sort((a, b) => b.right - a.right).slice(0, 8);
    return {
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      title: document.title,
      offenders,
    };
  });
  if (layout.document > layout.viewport + 1 || layout.body > layout.viewport + 1) {
    fail(route + " : débordement horizontal à " + viewport.width + "px (" +
      layout.document + "px de contenu). Éléments : " + JSON.stringify(layout.offenders));
  }
  if (!layout.title.trim()) fail(route + " : titre de page absent.");

  if (route === "/site/moderation.html") {
    if (await page.locator("#moderation-login").count() !== 1 ||
        !(await page.locator("#moderation-login").isDisabled())) {
      fail("Modération : la connexion doit rester désactivée tant qu'Logto n'est pas configuré.");
    }
    if (!(await page.locator("#moderation-queue-section").isHidden())) {
      fail("Modération : la file privée doit rester masquée sans authentification.");
    }
    const moderationStatus = await page.locator("#moderation-auth-status").textContent();
    if (!moderationStatus.includes("pas encore configurée")) {
      fail("Modération : l'état de configuration de l'authentification n'est pas expliqué.");
    }

    if (viewport.width === 390) {
      const moderatorPage = await browser.newPage({ viewport });
      await moderatorPage.addInitScript(() => { window.confirm = () => true; });
      await moderatorPage.route("**/auth-config.js", route => route.fulfill({
        status: 200, contentType: "application/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
        body: 'window.ZYVERIQ_AUTH_CONFIG = Object.freeze({endpoint:"https://logto.test",appId:"test-client",apiResource:"https://zyveriq-api.ahmedgeu1277.workers.dev",apiBaseUrl:"https://zyveriq-api.ahmedgeu1277.workers.dev"});'
      }));
      await moderatorPage.route("https://cdn.jsdelivr.net/npm/@logto/browser@3.1.2/+esm", route => route.fulfill({
        status: 200, contentType: "application/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
        body: 'export default class LogtoClient { constructor(config){window.__zyveriqLogtoConfig=config;window.__zyveriqTokenRequests=0;this.isAuthenticated=true;} async handleSignInCallback(){} async getAccessToken(resource){if(resource!=="https://zyveriq-api.ahmedgeu1277.workers.dev") throw new Error("wrong_resource");window.__zyveriqTokenRequests++;return "test-token-"+window.__zyveriqTokenRequests;} async signIn(){} async signOut(){} }'
      }));
      await moderatorPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/me", route => route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ok:true,authenticated:true,subject:"logto|moderator-browser-test"})
      }));
      let proposalReviewed = false;
      await moderatorPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/moderation/challenge-proposals", route => route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ok:true,items:proposalReviewed?[]:[{
          id:"323e4567-e89b-42d3-a456-426614174000",title:"Défi collectif test",
          description:"Créer un prototype simple et expliquer les étapes de réalisation.",
          theme:"creation",difficulty:"beginner",proposer:"NovaProposerTest",
          created_at:"2026-12-06T12:00:00.000Z"
        }]})
      }));
      await moderatorPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/moderation/challenge-proposals/323e4567-e89b-42d3-a456-426614174000/review", async route => {
        if (route.request().method() !== "POST") return route.continue();
        const payload = route.request().postDataJSON();
        if (payload.status !== "approved") {
          return route.fulfill({status:400,contentType:"application/json",body:JSON.stringify({ok:false,error:"invalid_review_status"})});
        }
        proposalReviewed = true;
        return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({
          ok:true,proposal:{id:"323e4567-e89b-42d3-a456-426614174000",status:"approved"},
          challenge:{id:"423e4567-e89b-42d3-a456-426614174000",points:20}
        })});
      });
      let moderationReviewed = false;
      await moderatorPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/moderation/submissions", route => route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ok:true,items:moderationReviewed?[]:[{
          id:"123e4567-e89b-42d3-a456-426614174000",
          challenge_id:"public-science-observe",
          challenge_title:"Observer un phénomène",
          participant:"NovaModeratorTest",
          submission_text:"J'ai observé un phénomène et noté les faits avec une méthode vérifiable.",
          status:"submitted",
          submitted_at:"2026-12-06T12:00:00.000Z"
        }]})
      }));
      await moderatorPage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/moderation/submissions/123e4567-e89b-42d3-a456-426614174000/review", async route => {
        if (route.request().method() !== "POST") return route.continue();
        const payload = route.request().postDataJSON();
        if (payload.status !== "approved") {
          return route.fulfill({status:400,contentType:"application/json",body:JSON.stringify({ok:false,error:"invalid_review_status"})});
        }
        moderationReviewed = true;
        return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({
          ok:true,submission:{id:"123e4567-e89b-42d3-a456-426614174000",status:"approved",awarded_points:25}
        })});
      });
      const moderationResponse = await moderatorPage.goto(BASE + route, { waitUntil:"domcontentloaded" });
      if (!moderationResponse || !moderationResponse.ok()) {
        fail("Modération : impossible d'ouvrir le parcours modérateur simulé.");
      } else {
        await moderatorPage.waitForFunction(() =>
          document.querySelector("#moderation-queue .zy-moderation-card")?.textContent.includes("NovaModeratorTest")
        );
        await moderatorPage.waitForFunction(() =>
          document.querySelector("#proposal-queue .zy-moderation-card")?.textContent.includes("NovaProposerTest")
        );
        if (await moderatorPage.locator("#challenge-proposal-section").isHidden()) {
          fail("Modération : la file des propositions de défis reste masquée pour un modérateur.");
        }
        const proposalCard = moderatorPage.locator("#proposal-queue .zy-moderation-card").first();
        if (!(await proposalCard.textContent()).includes("Défi collectif test")) {
          fail("Modération : la proposition de défi n'est pas affichée.");
        }
        await proposalCard.locator("button").first().click();
        await moderatorPage.waitForFunction(() => document.querySelector("#proposal-queue-status")?.textContent.includes("Aucune proposition"));
        if (!proposalReviewed) fail("Modération : l'approbation de la proposition n'a pas été envoyée à l'API.");

        await moderatorPage.locator(".zy-moderation-card button").first().click();
        await moderatorPage.waitForFunction(() =>
          document.querySelector("#moderation-queue-status")?.textContent.includes("25 points attribués")
        );
        if (!moderationReviewed) fail("Modération : la décision n'a pas été envoyée à l'API.");
        if (await moderatorPage.locator("#moderation-queue .zy-moderation-card").count() !== 0) {
          fail("Modération : une participation examinée reste dans la file d'attente.");
        }
      }
      await moderatorPage.close();
    }
  }

  if (route === "/site/compte.html") {
    if (await page.locator("#auth-login").count() !== 1 ||
        await page.locator("#auth-signup").count() !== 1 ||
        await page.locator("#auth-logout").count() !== 1) {
      fail("Compte : commandes de connexion absentes.");
    }
    if (await page.locator("#profile-form").count() !== 1 ||
        await page.locator("#profile-pseudonym").count() !== 1) {
      fail("Compte : formulaire de création du pseudonyme absent.");
    }
    if (!(await page.locator("#profile-form").isHidden())) {
      fail("Compte : le formulaire de pseudonyme doit rester masqué avant authentification.");
    }
    if (await page.locator('input[type="password"]').count()) {
      fail("Compte : aucun mot de passe ne doit être collecté directement par ZYVERIQ.");
    }
  }

  if (route === "/site/methode.html") {
    const selector = page.locator("#language");
    if (await selector.count() !== 1) fail("Méthode : sélecteur de langue absent.");
    else {
      await page.selectOption("#language", "en");
      if (await page.locator("h1").textContent() !== "Our method") {
        fail("Méthode : traduction anglaise incomplète.");
      }
      await page.selectOption("#language", "ar");
      const direction = await page.locator("html").getAttribute("dir");
      if (direction !== "rtl") fail("Méthode : le sens RTL arabe n'est pas activé.");
      await page.selectOption("#language", "fr");
      if (await page.locator("h1").textContent() !== "Notre méthode") {
        fail("Méthode : retour au français incorrect.");
      }
    }
    if (await page.locator('a[href="./index.html"]').count() !== 2) {
      fail("Méthode : les liens de retour à l'accueil sont absents.");
    }
  }

  if (route === "/site/index.html") {
    const navLinks = page.locator("nav a[href]");
    if (await navLinks.count() < 3) fail("Accueil : navigation principale incomplète.");
    if (await page.locator('nav a[href="./methode.html"]').count() !== 1) {
      fail("Accueil : lien vers la méthode éditoriale absent.");
    }
    const articles = page.locator("#articles");
    if (!(await articles.count())) fail("Accueil : zone des actualités absente.");
    // Attendre la fin réelle du rendu, pas seulement le changement anticipé du compteur.
    await page.waitForFunction(() => {
      const box = document.querySelector("#articles");
      const status = document.querySelector("#status");
      const terminalState = box && (
        box.querySelector(":scope > .article") ||
        box.querySelector(':scope > .empty[data-article-label="empty"]') ||
        box.querySelector(':scope > .empty[data-article-label="error"]')
      );
      return Boolean(status && status.textContent !== "Chargement…" && terminalState);
    }, { timeout: 15000 }).catch(() => {
      const statusText = document.querySelector("#status")?.textContent || "absent";
      fail("Accueil : rendu des actualités non terminé (statut=" + statusText +
        ", réponse articles.json=" + articlesResponseStatus + ").");
    });
    await page.waitForFunction(() => document.querySelector("#public-challenge-items .challenge-card h3")?.textContent === "Observer un phénomène");
    if (await page.locator("#public-challenge-items .challenge-card").count() !== 1) {
      fail("Défis : le catalogue public reçu par API n'est pas affiché.");
    }
    if (!(await page.locator("#challenge-login").isDisabled()) ||
        await page.locator("#public-challenge-items textarea").count() !== 0) {
      fail("Défis : un visiteur non connecté ne doit pas pouvoir soumettre une participation.");
    }

    // Parcours Logto simulé : soumission authentifiée puis historique privé.
    const challengePage = await browser.newPage({ viewport });
    await challengePage.route("**/auth-config.js", route => route.fulfill({
      status: 200, contentType: "application/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: 'window.ZYVERIQ_AUTH_CONFIG = Object.freeze({endpoint:"https://logto.test",appId:"test-client",apiResource:"https://zyveriq-api.ahmedgeu1277.workers.dev",apiBaseUrl:"https://zyveriq-api.ahmedgeu1277.workers.dev"});'
    }));
    await challengePage.route("https://cdn.jsdelivr.net/npm/@logto/browser@3.1.2/+esm", route => route.fulfill({
      status: 200, contentType: "application/javascript",
      headers: { "Access-Control-Allow-Origin": "*" },
      body: 'export default class LogtoClient { constructor(config){window.__zyveriqLogtoConfig=config;window.__zyveriqTokenRequests=0;this.isAuthenticated=true;} async handleSignInCallback(){} async getAccessToken(resource){if(resource!=="https://zyveriq-api.ahmedgeu1277.workers.dev") throw new Error("wrong_resource");window.__zyveriqTokenRequests++;return "test-token-"+window.__zyveriqTokenRequests;} async signIn(){} async signOut(){} }'
    }));
    await challengePage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/challenges?limit=50", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,count:1,items:[{
        id:"public-science-observe",title:"Observer un phénomène",
        description:"Décris une observation et distingue les faits des hypothèses.",
        theme:"science",difficulty:"beginner",points:20
      }]})
    }));
    await challengePage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/me", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,authenticated:true,subject:"logto|challenge-browser-test"})
    }));
    await challengePage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/me/clubs", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,items:[{id:"123e4567-e89b-42d3-a456-426614174000",name:"Atelier test"}]})
    }));
    await challengePage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/profile", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,profile:{id:"challenge-user",pseudonym:"NovaTest"}})
    }));
    let challengeSubmitted = false;
    let challengeClubAttributed = false;
    await challengePage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/me/submissions", route => route.fulfill({
      status: 200, contentType: "application/json",
      body: JSON.stringify({ok:true,items:challengeSubmitted?[{
        id:"submission-test",challenge_id:"public-science-observe",challenge_title:"Observer un phénomène",
        status:"submitted",awarded_points:0,submitted_at:"2026-12-06T12:00:00.000Z",reviewed_at:null
      }]:[]})
    }));
    await challengePage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/challenges/public-science-observe/submissions", async route => {
      if (route.request().method() !== "POST") return route.continue();
      const payload = route.request().postDataJSON();
      if (typeof payload.text !== "string" || payload.text.length < 30 || (payload.club_id && payload.club_id !== "123e4567-e89b-42d3-a456-426614174000")) {
        return route.fulfill({status:400,contentType:"application/json",body:JSON.stringify({ok:false,error:"invalid_submission"})});
      }
      challengeSubmitted = true;
      challengeClubAttributed = payload.club_id === "123e4567-e89b-42d3-a456-426614174000";
      return route.fulfill({status:201,contentType:"application/json",body:JSON.stringify({
        ok:true,submission:{id:"submission-test",challenge_id:"public-science-observe",status:"submitted"}
      })});
    });
    await challengePage.route("https://zyveriq-api.ahmedgeu1277.workers.dev/v1/feedback", route => route.fulfill({
      status:200,contentType:"application/json",body:JSON.stringify({ok:true,comments:[],rating:{count:0,average:null}})
    }));
    const challengeResponse = await challengePage.goto(BASE + route, {waitUntil:"domcontentloaded"});
    if (!challengeResponse || !challengeResponse.ok()) {
      fail("Défis : impossible d'ouvrir le parcours Logto simulé.");
    } else {
      await challengePage.waitForFunction(() =>
        document.querySelector("#challenge-auth-status")?.textContent.includes("NovaTest") &&
        document.querySelector("#public-challenge-items textarea")
      );
      await challengePage.locator("#public-challenge-items select[name=club_id]").selectOption("123e4567-e89b-42d3-a456-426614174000");
      await challengePage.locator("#public-challenge-items textarea").fill(
        "J'ai observé la condensation sur un verre froid. Les gouttelettes sont visibles à l'extérieur ; l'explication par la condensation est une hypothèse à vérifier."
      );
      await challengePage.locator("#public-challenge-items button[type=submit]").click();
      await challengePage.waitForFunction(() =>
        document.querySelector("#challenge-history-items")?.textContent.includes("Observer un phénomène")
      );
      if (!challengeSubmitted) fail("Défis : la participation n'a pas été envoyée à l'API.");
      if (!challengeClubAttributed) fail("Club choice was not sent with the submission.");
      const historyText = await challengePage.locator("#challenge-history-items").textContent();
      if (!historyText.includes("En attente de validation") && !historyText.includes("Awaiting review")) {
        fail("Défis : l'historique privé ne montre pas l'état de la participation. Contenu reçu : " + JSON.stringify(historyText));
      }
    }
    await challengePage.close();

    const displayedArticles = await page.locator("#articles > .article").count();
    if (displayedArticles < 1) {
      const statusText = await page.locator("#status").textContent().catch(() => "absent");
      fail("Accueil : aucune carte d'actualité n'est affichée (statut=" +
        statusText + ", réponse articles.json=" + articlesResponseStatus + ").");
    }
    const initialFilterCount = await page.locator("#article-filter-count").textContent();
    await page.selectOption("#article-category", "gaming");
    await page.waitForFunction(() => {
      const count = document.querySelector("#article-filter-count")?.textContent || "";
      return count !== "";
    });
    const gamingCount = await page.locator("#articles > .article:not([hidden])").count();
    if (gamingCount < 1) fail("Accueil : le filtre jeux vidéo ne renvoie aucun article.");
    await page.selectOption("#article-category", "all");
    await page.locator("#article-search").fill("GTA");
    const searchCount = await page.locator("#articles > .article:not([hidden])").count();
    if (searchCount < 1) fail("Accueil : la recherche textuelle ne trouve pas un article GTA.");
    await page.locator("#article-search").fill("");
    const sourceLabels = page.locator('#articles [data-article-label="sources"]');
    if (await sourceLabels.count() < 1) {
      fail("Accueil : libellé de source introuvable pour vérifier les traductions.");
    } else {
      await page.selectOption("#language", "fr");
      const originalArticleTitle = await page.locator("#articles .article h3").first().textContent();
      const originalArticleAudio = await page.locator("#articles .article audio").first().getAttribute("src");
      await page.selectOption("#language", "de");
      const germanPageTitle = await page.title();
      const germanChallenges = await page.locator('nav a[href="#challenges"] [data-i18n="challengesNav"]').textContent();
      if (germanPageTitle !== "Zyveriq — Tech, KI & Gaming" || germanChallenges !== "Herausforderungen") {
        fail("Accueil : le titre ou les liens de navigation ne sont pas traduits en allemand.");
      }
      const germanSources = await sourceLabels.first().textContent();
      if (germanSources !== "Quellen") fail("Accueil : le libellé dynamique des sources n'est pas traduit en allemand.");
      await page.evaluate(() => {
        window.nexoraArticles[0].translations = {de:{
          title:"Übersetzter Testtitel",
          summary:"Dies ist eine geprüfte Übersetzungsprobe.",
          verdict:"Die Quellen bestätigen diese Aussage.",
          tip:"Die Originalquelle lesen."
        }};
        window.observatoireApplyArticleLanguage("de");
      });
      if ((await page.locator("#articles .article h3").first().textContent()) !== "Übersetzter Testtitel") {
        fail("Accueil : le titre d'article traduit n'est pas affiché.");
      }
      if (!(await page.locator("#articles .article").first().textContent()).includes("geprüfte Übersetzungsprobe")) {
        fail("Accueil : le résumé traduit n'est pas affiché.");
      }
      const audioIndexes = await page.evaluate(() => ({
        target: window.nexoraArticles.findIndex(item => typeof item.audio_url === "string" && item.audio_url.trim()),
        alternate: window.nexoraArticles.findIndex((item, index) => index !== 0 && typeof item.audio_url === "string" && item.audio_url.trim())
      }));
      if (audioIndexes.target < 0) {
        fail("Accueil : aucun article avec audio disponible pour tester la traduction.");
      } else {
        const alternateIndex = audioIndexes.alternate >= 0 ? audioIndexes.alternate : audioIndexes.target;
        await page.evaluate(({target, alternate}) => {
          const item = window.nexoraArticles[target];
          item.translations = {
            ...(item.translations || {}),
            de: {
              ...(item.translations?.de || {}),
              audio_url: window.nexoraArticles[alternate].audio_url
            }
          };
          window.observatoireApplyArticleLanguage("de");
        }, {target: audioIndexes.target, alternate: alternateIndex});
        const translatedAudioExpected = await page.evaluate(index =>
          "./" + window.nexoraArticles[index].audio_url.replace(/^\.\//, "").replace(/^site\//, ""),
        alternateIndex);
        const translatedAudioActual = await page.locator("#articles .article").nth(audioIndexes.target)
          .locator("audio").getAttribute("src");
        if (translatedAudioActual !== translatedAudioExpected) {
          fail("Accueil : l'audio traduit ne suit pas la langue sélectionnée.");
        }
      }
      await page.selectOption("#language", "fr");
      if ((await page.locator("#articles .article h3").first().textContent()) !== originalArticleTitle) {
        fail("Accueil : le texte original n'est pas restauré après changement de langue.");
      }
      if ((await page.locator("#articles .article audio").first().getAttribute("src")) !== originalArticleAudio) {
        fail("Accueil : l'audio français n'est pas restauré après changement de langue.");
      }
      await page.selectOption("#language", "ar");
      const arabic = await page.evaluate(() => ({
        direction: document.documentElement.dir,
        sources: document.querySelector('#articles [data-article-label="sources"]')?.textContent,
      }));
      if (arabic.direction !== "rtl" || arabic.sources !== "المصادر") {
        fail("Accueil : la traduction arabe dynamique ou le sens RTL est incorrect.");
      }
      await page.selectOption("#language", "fr");
    }
    const challengeButtons = page.locator("[data-challenge-index]");
    if (await challengeButtons.count() !== 6) {
      fail("Accueil : les six défis interactifs ne sont pas affichés.");
    } else {
      const localNote = await page.locator("#challenge-local-note").textContent();
      if (!localNote.includes("cet appareil") || !localNote.includes("classement mondial")) {
        fail("Défis : la progression locale n'est pas clairement distinguée d'un classement mondial.");
      }
      await page.locator('[data-challenge-index="0"]').click();
      if ((await page.locator("#challenge-score").textContent()).trim() !== "20 points") {
        fail("Défis : le score ne progresse pas après validation.");
      }
      await page.reload({ waitUntil: "domcontentloaded" });
      if ((await page.locator("#challenge-score").textContent()).trim() !== "20 points") {
        fail("Défis : la progression locale n'est pas conservée après rechargement.");
      }
      await page.selectOption("#language", "en");
      if ((await page.locator("#challenge-title").textContent()) !== "Zyveriq challenges") {
        fail("Défis : le tableau n'est pas traduit en anglais.");
      }
      if ((await page.locator('[data-challenge-index="0"]').textContent()) !== "Challenge completed") {
        fail("Défis : l'état du défi ne suit pas la langue sélectionnée.");
      }
      if ((await page.locator("#challenge-rank").textContent()) !== "Curious") {
         fail("Défis : le rang local ne progresse pas avec les points.");
       }
       await page.locator("#challenge-reset").click();
      if ((await page.locator("#challenge-score").textContent()).trim() !== "0 points") {
        fail("Défis : la réinitialisation du score local échoue.");
      }
      await page.selectOption("#language", "fr");
    }
    const publicThemeFilter = page.locator("#public-challenge-theme");
    if (await publicThemeFilter.count() !== 1) {
      fail("Défis publics : filtre par thème absent.");
    } else {
      await page.selectOption("#language", "en");
      if ((await page.locator("#public-challenge-theme-label").textContent()) !== "Filter by theme") {
        fail("Défis publics : le filtre ne suit pas la langue anglaise.");
      }
      await page.selectOption("#language", "fr");
      if ((await page.locator("#public-challenge-theme-label").textContent()) !== "Filtrer par thème") {
        fail("Défis publics : le filtre ne revient pas au français.");
      }
    }
    const audioControls = await page.locator("audio").evaluateAll(nodes =>
      nodes.every(node => node.controls)
    );
    if (!audioControls) fail("Accueil : un lecteur audio ne possède pas de commandes.");
    for (const link of await navLinks.all()) {
      const href = await link.getAttribute("href");
      if (href && href.startsWith("#")) {
        const target = href.slice(1);
        if (target && !(await page.locator(`[id="${target}"]`).count())) {
          fail("Accueil : ancre de navigation introuvable " + href);
        }
      }
    }
  }

  if (route === "/site/documentaire-test.html") {
    const selector = page.locator("#language");
    if (!(await selector.count())) fail("Documentaire : sélecteur de langue absent.");
    else {
      const frenchBaseline = await page.evaluate(() => ({
        title: document.querySelector("header h1").textContent,
        sections: [...document.querySelectorAll("main > section")].map(section => ({
          heading: section.querySelector("h2")?.textContent || "",
          paragraph: section.querySelector("p")?.textContent || ""
        })),
        sourceLinks: [...document.querySelectorAll("main a[href^='https://']")].map(link => link.textContent)
      }));
      const mediaManifest = await page.evaluate(() =>
        JSON.parse(document.getElementById("translation-data").textContent || "{}")
      );
      const supportedLanguages = await selector.locator("option:enabled").evaluateAll(options =>
        options.map(option => option.value).filter(language => language !== "fr")
      );
      const manifestLanguages = Object.keys(mediaManifest).sort();
      if (JSON.stringify([...supportedLanguages].sort()) !== JSON.stringify(manifestLanguages)) {
        fail("Documentaire : les langues activées ne correspondent pas aux traductions réellement disponibles.");
      }
      for (const language of supportedLanguages) {
        const item = mediaManifest[language];
        if (!item || !item.text || !item.text.title || !item.text.intro ||
            !Array.isArray(item.text.chapters) || item.text.chapters.length < 4 ||
            item.text.chapters.some(chapter => !chapter.title || !chapter.summary || !chapter.verdict || !chapter.tip)) {
          fail("Documentaire : traduction incomplète pour " + language + ".");
          continue;
        }
        for (const [field, folder] of [["audio", "audio"], ["video", "video"], ["subtitles", "video"]]) {
          const filename = item[field];
          if (typeof filename !== "string" || !filename || filename.includes("/") || filename.includes(String.fromCharCode(92))) {
            fail("Documentaire : chemin invalide pour " + field + " (" + language + ").");
          } else {
            const response = await page.request.get(BASE + "/site/" + folder + "/" + filename);
            if (!response.ok()) fail("Documentaire : média inaccessible pour " + field + " (" + language + ").");
          }
        }
        await page.selectOption("#language", language);
        const state = await page.evaluate(() => ({
          title: document.querySelector("header h1").textContent,
          intro: document.querySelector("main > section p")?.textContent || "",
          chapterTitle: document.querySelectorAll("main > section h2")[1]?.textContent || "",
          audio: document.getElementById("documentary-audio").getAttribute("src"),
          video: document.getElementById("documentary-video").getAttribute("src"),
          subtitles: document.getElementById("subtitle-track").getAttribute("src"),
          sourceLinks: [...document.querySelectorAll("main a[href^='https://']")].map(link => link.textContent)
        }));
        const source = await page.locator(".sources-heading").first().textContent();
        const note = await page.locator('[data-i18n="contentNote"]').textContent();
        if (!source || !source.trim()) fail("Documentaire : libellé des sources absent pour " + language + ".");
        if (!note || note.length < 20) fail("Documentaire : note sur la langue du contenu absente pour " + language + ".");
        if (state.title !== item.text.title) fail("Documentaire : titre non traduit pour " + language + ".");
        if (state.intro !== item.text.intro) fail("Documentaire : introduction non traduite pour " + language + ".");
        if (state.chapterTitle !== item.text.chapters[0]?.title) fail("Documentaire : chapitre non traduit pour " + language + ".");
        if (state.audio !== "audio/" + item.audio) fail("Documentaire : audio incorrect pour " + language + ".");
        if (state.video !== "video/" + item.video) fail("Documentaire : vidéo incorrecte pour " + language + ".");
        if (state.subtitles !== "video/" + item.subtitles) fail("Documentaire : sous-titres incorrects pour " + language + ".");
        if (JSON.stringify(state.sourceLinks) !== JSON.stringify(frenchBaseline.sourceLinks)) {
          fail("Documentaire : les liens ou noms des sources ont été modifiés pour " + language + ".");
        }
      }
      await page.selectOption("#language", "ar");
      const direction = await page.evaluate(() => document.documentElement.dir);
      if (direction !== "rtl") fail("Documentaire : le sens RTL arabe n'est pas appliqué.");
      await page.selectOption("#language", "fr");
      const restored = await page.evaluate(() => ({
        title: document.querySelector("header h1").textContent,
        sections: [...document.querySelectorAll("main > section")].map(section => ({
          heading: section.querySelector("h2")?.textContent || "",
          paragraph: section.querySelector("p")?.textContent || ""
        })),
        audio: document.getElementById("documentary-audio").getAttribute("src"),
        video: document.getElementById("documentary-video").getAttribute("src"),
        subtitles: document.getElementById("subtitle-track").getAttribute("src")
      }));
      if (restored.title !== frenchBaseline.title) fail("Documentaire : le titre français n'est pas restauré.");
      if (JSON.stringify(restored.sections) !== JSON.stringify(frenchBaseline.sections)) {
        fail("Documentaire : le texte français n'est pas restauré après changement de langue.");
      }
      if (!/^audio\/documentaire-test-.*\.mp3$/.test(restored.audio || "")) {
        fail("Documentaire : le lecteur audio français n'est pas restauré.");
      }
      if (!/^video\/documentaire-test-.*\.mp4$/.test(restored.video || "")) {
        fail("Documentaire : la vidéo française n'est pas restaurée.");
      }
      if (restored.subtitles !== null) fail("Documentaire : les sous-titres traduits restent actifs en français.");
    }
  }



  if (pageErrors.length) {
    fail(route + " : erreurs navigateur : " + pageErrors.slice(0, 3).join(" | "));
  }
  console.log("OK " + route + " (" + viewport.width + "px) — " + layout.title);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const route of PAGES) {
      for (const width of [390, 768, 1440]) {
        await inspectPage(browser, route, { width, height: 900 });
      }
    }
  } finally {
    await browser.close();
  }
  if (failures.length) {
    console.error("\nÉCHECS :\n- " + failures.join("\n- "));
    process.exit(1);
  }
  console.log("Parcours responsive terminés : 3 pages × 3 largeurs.");
})().catch(error => {
  console.error(error);
  process.exit(1);
});
