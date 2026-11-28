# Instructions des agents — Night Heist

## Projet jeu

1. Une classe par fichier ; le fichier est nommé en camelCase (`guard.js` → `class Guard`).
2. Tout élément animé ou susceptible de bouger étend `Vehicle`, y compris les obstacles et objets actuellement immobiles.
3. Tout mouvement passe par `applyForce()` puis `update()` ; une position ne change directement que pendant l'initialisation ou une téléportation.
4. Ne jamais réécrire un comportement de `core/vehicle.js` (`seek`, `flee`, `arrive`, `pursue`, `pursuePerfect`, `evade`, `wander`, `follow`, `avoid`, `separate`, `boundaries`, `align`, `cohesion`). L'étendre seulement si nécessaire et justifier l'écart dans `HANDOVER.md`.
5. Chaque comportement retourne un `p5.Vector` limité à `maxForce` ; ses poids proviennent de `CONFIG`.
6. Tous les paramètres réglables vivent dans l'objet unique `CONFIG` de `config.js` ; aucun nombre magique dans les classes.
7. Chaque classe fournit `debugDraw()`, appelé uniquement lorsque `CONFIG.debug.enabled` vaut `true`.
8. Les commentaires en français expliquent pourquoi une force est appliquée.
9. Chaque `show()` encadre son état p5 avec `push()` / `pop()` ; éviter les allocations de vecteurs dans `draw()` et préférer `magSq()` dans les boucles critiques.
10. `reference/` est une copie de cours en lecture seule et ne doit jamais être modifié.

Le projet utilise JavaScript ES6 et p5.js chargés par des balises `<script>`, sans bundler ni bibliothèque supplémentaire sans accord préalable.

Au début d'une session, lire `AGENTS.md`, `GAME_SPEC.md`, `HANDOVER.md`, puis `core/vehicle.js`. À la fin d'une tâche, mettre à jour `HANDOVER.md` et produire le rapport prévu par sa section 8.
