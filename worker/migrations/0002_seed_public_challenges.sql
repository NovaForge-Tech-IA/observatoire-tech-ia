-- Seed a small public catalogue. INSERT OR IGNORE keeps this migration safe to retry.
INSERT OR IGNORE INTO challenges
  (id, title, description, theme, difficulty, points, starts_at, ends_at, status)
VALUES
  ('public-science-observe', 'Observer un phénomène', 'Choisis un phénomène scientifique du quotidien, décris ce que tu observes et distingue tes observations de tes hypothèses.', 'science', 'beginner', 20, '2026-01-01T00:00:00.000Z', '2035-01-01T00:00:00.000Z', 'open'),
  ('public-ai-source-check', 'Vérifier une affirmation sur l’IA', 'Trouve une affirmation publique sur l’intelligence artificielle, retrouve une source primaire et note ce qui reste incertain.', 'ia', 'beginner', 25, '2026-01-01T00:00:00.000Z', '2035-01-01T00:00:00.000Z', 'open'),
  ('public-gaming-design', 'Analyser une mécanique de jeu', 'Étudie une mécanique de jeu vidéo et explique ses règles, ses choix de conception et ses effets sur l’expérience.', 'gaming', 'beginner', 20, '2026-01-01T00:00:00.000Z', '2035-01-01T00:00:00.000Z', 'open'),
  ('public-web-accessibility', 'Améliorer une page web', 'Repère trois améliorations d’accessibilité possibles sur une page web et explique comment les tester au clavier.', 'creation', 'intermediate', 35, '2026-01-01T00:00:00.000Z', '2035-01-01T00:00:00.000Z', 'open'),
  ('public-butterfly-effects', 'Cartographier un effet papillon', 'Pars d’un petit changement hypothétique et dessine plusieurs chaînes de conséquences plausibles, avec les conditions et incertitudes.', 'science', 'intermediate', 35, '2026-01-01T00:00:00.000Z', '2035-01-01T00:00:00.000Z', 'open'),
  ('public-create-project', 'Créer un mini-prototype', 'Réalise un petit prototype numérique local, décris son objectif et indique ce qui fonctionne et ce qui reste à faire.', 'creation', 'advanced', 50, '2026-01-01T00:00:00.000Z', '2035-01-01T00:00:00.000Z', 'open');
