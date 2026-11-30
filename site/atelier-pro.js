(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const fields = ["studio-idea","studio-kind","studio-platform","studio-level","studio-budget","studio-priority"];
  const steps = {
    site:["Cadrage éditorial et arborescence : pages, navigation, public et objectifs.","Direction artistique : identité, typographie, couleurs, composants et version mobile.","Construction accessible : HTML sémantique, CSS maintenable et interactions progressives.","Contenus, référencement, performances et respect des droits des médias.","Tests multi-navigateurs, contrôles de sécurité, documentation et publication."],
    webapp:["Cahier des charges : rôles, parcours, données et critères d'acceptation.","Architecture : frontend, API, stockage, authentification et limites de sécurité.","Prototype UX : écrans, états vides, erreurs, chargement et responsive.","Développement par petites fonctionnalités avec tests automatisés.","Audit sécurité, accessibilité, sauvegarde, observabilité et déploiement."],
    mobile:["Définir les plateformes, appareils minimums, permissions et parcours hors ligne.","Choisir une technologie adaptée et valider un prototype sur appareil réel.","Construire navigation, stockage sécurisé, accessibilité et gestion réseau.","Tester tailles d'écran, performances, permissions et reprise après erreur.","Préparer signature, confidentialité, documentation et distribution conforme."],
    game:["Définir la boucle de jeu, le public, la plateforme et un prototype minimal.","Écrire le game design document : contrôles, règles, progression et niveaux.","Créer une scène jouable, les ressources originales et les systèmes de base.","Profiler, tester les sauvegardes, collisions, contrôles et performances.","Préparer build, crédits, licences, tests utilisateurs et notes de version."],
    desktop:["Définir les systèmes visés, les données locales et les besoins d'installation.","Choisir le framework et isoler les opérations sensibles.","Créer l'interface, les fonctions principales et les messages d'erreur.","Tester installation, mises à jour, sauvegarde, sécurité et compatibilité.","Produire les paquets, la documentation et les sommes de contrôle."],
    video:["Établir angle, public, durée, sources vérifiables et droits d'utilisation.","Écrire le script et le storyboard plan par plan.","Préparer voix, visuels originaux, sous-titres et piste audio.","Monter, vérifier les faits, synchroniser et contrôler le mixage.","Exporter, relire les sous-titres et archiver les sources et licences."],
    audio:["Définir format, durée, public, ton et conditions d'écoute.","Écrire le script et identifier les sons dont les droits sont vérifiés.","Enregistrer ou synthétiser la voix, puis nettoyer les pistes.","Monter, normaliser, écouter au casque et sur haut-parleurs.","Exporter, documenter les sources et conserver le projet modifiable."],
    other:["Transformer l'idée en objectifs mesurables et livrables concrets.","Comparer les outils gratuits et choisir une architecture simple.","Construire une première version testable sans fonctions fictives.","Tester avec des scénarios réalistes et corriger les défauts observés.","Documenter, sauvegarder et préparer une livraison vérifiable."]
  };
  const labels = {site:"Site web",webapp:"Application web",mobile:"Application mobile",game:"Jeu vidéo",desktop:"Logiciel ordinateur",video:"Vidéo / documentaire",audio:"Projet audio",other:"Autre projet"};
  const savedKey = "zyveriq-studio-brief-v1";
  const safe = (value) => String(value || "").trim();
  function makePrompt(data) {
    const plan = steps[data.kind] || steps.other;
    return [
      "RÔLE : Tu es une équipe senior composée d'un architecte logiciel, d'un designer UX/UI, d'un développeur, d'un ingénieur QA et d'un spécialiste sécurité.",
      "MISSION : Transformer le besoin ci-dessous en produit réellement fonctionnel, maintenable et testable. Ne prétends jamais qu'une fonction existe sans l'avoir implémentée et vérifiée.",
      "",
      "IDÉE ET BESOIN :\n" + data.idea,
      "TYPE : " + (labels[data.kind] || "Projet") + "\nPLATEFORME : " + data.platform + "\nNIVEAU : " + data.level + "\nBUDGET : " + data.budget + "\nPRIORITÉ : " + data.priority,
      "",
      "MÉTHODE OBLIGATOIRE :",
      "1. Inspecte d'abord les fichiers et l'environnement existants. Ne remplace pas des fonctions sans comprendre leurs dépendances.",
      "2. Pose les hypothèses explicitement. Si une information bloque vraiment, pose une seule question ciblée ; sinon avance avec des choix réversibles.",
      "3. Propose une architecture courte et des étapes vérifiables. Privilégie les outils gratuits, open source et les standards ouverts. Signale les quotas, clés API et coûts éventuels.",
      "4. Construis une première version utilisable. Pas de boutons décoratifs, de faux comptes, de données inventées ou de fonctions simulées présentées comme réelles.",
      "5. Applique une direction visuelle cohérente, une hiérarchie claire, une mise en page responsive et une accessibilité clavier.",
      "6. Ajoute des tests pour les fonctions importantes. Lance les tests, corrige les erreurs et indique précisément ce qui n'a pas pu être vérifié.",
      "7. Protège les secrets côté serveur, valide les entrées, limite les permissions et ne publie aucune donnée privée.",
      "8. Termine par un rapport : fichiers modifiés, fonctions opérationnelles, tests réussis/échoués, limites et prochaine étape.",
      "",
      "PLAN DE TRAVAIL PROPOSÉ :\n" + plan.map((item,i)=>(i+1)+". "+item).join("\n"),
      "",
      "CONTRAINTE : budget de départ 0 €. Ne déclenche aucun achat, abonnement, publication publique ou action irréversible sans autorisation explicite."
    ].join("\n");
  }
  function collect() {
    return {idea:safe($("studio-idea").value),kind:$("studio-kind").value,platform:$("studio-platform").value,level:$("studio-level").value,budget:$("studio-budget").value,priority:$("studio-priority").value};
  }
  function save() {
    try { localStorage.setItem(savedKey, JSON.stringify(collect())); } catch (_) {}
  }
  function restore() {
    try {
      const data = JSON.parse(localStorage.getItem(savedKey) || "null");
      if (!data || typeof data !== "object") return;
      fields.forEach(id => { const key=id.replace("studio-",""); if (typeof data[key] === "string" && $(id)) $(id).value=data[key]; });
    } catch (_) {}
  }
  function plan() {
    const data=collect();
    if (data.idea.length < 15) {
      $("studio-message").textContent="Décris ton idée en au moins 15 caractères pour préparer un plan utile.";
      $("studio-idea").focus();
      return;
    }
    const planItems=steps[data.kind] || steps.other;
    $("studio-empty").hidden=true;
    $("studio-result").hidden=false;
    $("studio-kind-label").textContent=labels[data.kind] || "Projet";
    $("studio-result-title").textContent=data.idea.length>92?data.idea.slice(0,89)+"…":data.idea;
    const list=$("studio-steps"); list.replaceChildren();
    planItems.forEach(item=>{const li=document.createElement("li");li.textContent=item;list.append(li);});
    $("studio-prompt").value=makePrompt(data);
    $("studio-message").textContent="Plan préparé localement. Aucun texte n'a été envoyé à un service externe.";
    save();
  }
  async function copyPrompt() {
    const value=$("studio-prompt").value;
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else { $("studio-prompt").focus(); $("studio-prompt").select(); if(!document.execCommand("copy")) throw new Error("copy"); }
      $("studio-message").textContent="Prompt copié. Colle-le dans l'assistant IA de ton choix.";
    } catch (_) { $("studio-message").textContent="Sélectionne le texte du prompt puis copie-le manuellement."; $("studio-prompt").focus(); $("studio-prompt").select(); }
  }
  function downloadSpec() {
    const data=collect();
    const content="# Cahier des charges — Zyveriq\n\n## Idée\n"+data.idea+"\n\n## Paramètres\n- Type : "+(labels[data.kind]||"Projet")+"\n- Plateforme : "+data.platform+"\n- Niveau : "+data.level+"\n- Budget : "+data.budget+"\n- Priorité : "+data.priority+"\n\n## Plan\n"+(steps[data.kind]||steps.other).map((s,i)=>(i+1)+". "+s).join("\n")+"\n\n## Prompt de réalisation\n\n"+$("studio-prompt").value+"\n";
    const blob=new Blob([content],{type:"text/markdown;charset=utf-8"});
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="zyveriq-cahier-des-charges.md";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
    $("studio-message").textContent="Cahier des charges téléchargé.";
  }
  $("studio-plan").addEventListener("click",plan);
  $("studio-copy").addEventListener("click",copyPrompt);
  $("studio-download").addEventListener("click",downloadSpec);
  fields.forEach(id=>$(id).addEventListener("change",save));
  $("studio-idea").addEventListener("input",save);
  $("studio-reset").addEventListener("click",()=>{
    fields.forEach(id=>{if(id==="studio-idea")$(id).value="";else $(id).selectedIndex=0;});
    $("studio-result").hidden=true;$("studio-empty").hidden=false;$("studio-message").textContent="";
    try{localStorage.removeItem(savedKey);}catch(_){}
  });
  restore();
})();
