# AGENTS.md — Night Heist
Jeu d'infiltration 2D en p5.js (JavaScript ES6, <script> dans index.html, sans bundler).
Projet noté : le prof évalue la compréhension et l'usage des steering behaviors.
## Au début de chaque session
Lire dans l'ordre : AGENTS.md, GAME_SPEC.md, HANDOVER.md, core/vehicle.js. Résumer en 10 lignes
(jeu, phase actuelle, plan) et attendre mon « go » avant de coder.
## Règles non négociables
1. Une classe par fichier, nom de fichier en camelCase.
2. Tout élément animé ou susceptible de bouger est un `extends Vehicle`.
3. Mouvement uniquement via applyForce() + update(). Jamais pos.x += ... à la main, sauf initialisation ou téléportation volontaire.
4. Ne JAMAIS réécrire un comportement présent dans core/vehicle.js (seek, flee, arrive, pursue,
   pursuePerfect, evade, wander, follow, avoid, separate, boundaries, align, cohesion) : l'appeler.
5. Chaque comportement retourne un p5.Vector limité à maxForce ; poids dans CONFIG.
6. Tous les paramètres dans config.js (objet CONFIG unique). Pas de nombre magique.
7. Chaque classe a un debugDraw() appelé seulement si CONFIG.debug.enabled.
8. Commentaires en français qui expliquent POURQUOI une force est appliquée.
9. push()/pop() dans chaque show(), peu d'allocations dans draw(), magSq() dans les boucles critiques.
10. Ne jamais modifier reference/ (lecture seule) ni core/vehicle.js sans accord écrit de ma part.
11. Les sprites PNG sont autorisés dans `assets/sprites/` ; leur source (outil, date, prompts) est documentée dans `docs/ai-assets/CREDITS.md` ; les scripts d'outillage (Python, Pillow) vivent dans `tools/` ; aucune nouvelle bibliothèque n'est ajoutée au JEU.
12. Obstacle : r vaut 2 × le rayon visuel (convention de core/vehicle.js). Pour TOUTE géométrie (collision, vision, placement), utiliser r_pourDessin ; r ne sert qu'à avoid.
13. À la fin de chaque tâche, après le commit, exécuter `git push` (branche courante). Si le push échoue, afficher l'erreur exacte, ne PAS modifier la configuration git ni les identifiants, et continuer le rapport.
## À la fin de chaque tâche
Mettre à jour HANDOVER.md (journal, état, roadmap), commiter, puis produire le
« RAPPORT POUR CLAUDE » (HANDOVER.md section 8) et l'« EXPLICATION POUR MOI » (5 lignes).
