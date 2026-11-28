# HANDOVER — Night Heist

Source unique de vérité pour passer d'une IA à une autre (Codex, Claude, Gemini, Copilot…) et pour que Claude relise ton travail.
**Toute IA doit lire ce fichier en premier et le mettre à jour en dernier.**

---

## 1. Protocole (obligatoire pour toute IA)

**Au début d'une session**
1. Lire `AGENTS.md`, `GAME_SPEC.md`, ce fichier, puis `core/vehicle.js`.
2. Résumer en 10 lignes : le jeu, la phase en cours, ce qui reste. Attendre le « go ».

**Pendant le travail**
- Une tâche à la fois, petits diffs, un commit par tâche (`git commit -m "phase2: guard follow + detection cone"`).
- Ne jamais modifier `core/vehicle.js` sans l'écrire dans « Décisions » avec la raison.

**À la fin de chaque tâche (même petite)**
1. Ajouter une entrée en haut de la section 4 (« Journal des modifications »), format ci-dessous.
2. Mettre à jour la section 2 (« État actuel ») et la section 3 (« Roadmap »).
3. Si quelque chose a raté : ajouter une entrée dans la section 6 (« Échecs & leçons ») et demander à l'utilisateur de sauvegarder un screenshot dans `docs/traces/`.
4. Produire le **Rapport pour Claude** (section 8) dans la réponse, prêt à copier-coller.
5. Produire l'**Explication pour moi** : 5 lignes sur quelle force est appliquée et pourquoi.

**Interdit** : prétendre qu'une chose fonctionne sans dire comment la tester ; supprimer une entrée du journal ; réécrire un comportement déjà présent dans `core/vehicle.js`.

---

## 2. État actuel

- Phase en cours : **Phase 0** (fondations locales terminées ; test navigateur et déploiement GitHub Pages restants)
- Dernière tâche terminée : structure initiale, copie du `Vehicle` du cours et page p5 minimale
- Prochaine tâche suggérée : valider visuellement la page avec Live Server, puis déployer la page vide sur GitHub Pages avant la phase 1
- Lien du jeu : —
- Lien de la vidéo : —
- IDE utilisé : —
- Modèles d'IA utilisés (à compléter au fil du temps) : Codex (GPT-5), fondations de la phase 0

## 3. Roadmap

- [ ] Phase 0 — Préparation (repo, Pages, docs)
- [ ] Phase 1 — Noyau jouable (Thief, obstacles, debug, admin minimal)
- [ ] Phase 2 — Garde en patrouille (follow, separate, cône de vision)
- [ ] Phase 3 — Machine à états + BehaviorManager + bruit
- [ ] Phase 4 — Boucle de jeu complète (butin, sortie, alerte, pièce, HUD, 3 niveaux)
- [ ] Phase 5 — Chiens, caméras, coordination (`offsetPursue`)
- [ ] Phase 6 — Évolution des gardes (ADN)
- [ ] Phase 7 — Finition (son, lumière, menu, presets)
- [ ] Phase 8 — Livrables (vidéo, README, traces)

## 4. Journal des modifications (le plus récent en haut)

Format d'entrée :

```markdown
### #<n> — <AAAA-MM-JJ> — <Agent / modèle> — Phase <N>
- **Tâche** : <une phrase>
- **Fichiers créés** : ...
- **Fichiers modifiés** : ... (avec une ligne par fichier : ce qui a changé)
- **Comportements touchés** : <nom> poids <avant → après>, ou « aucun »
- **Paramètres ajoutés dans config.js** : ...
- **Comment tester** : <étapes précises, touches, ce qu'on doit voir>
- **Ça marche** : ...
- **Ça ne marche pas / limites** : ...
- **Décisions prises et pourquoi** : ...
- **Temps passé (estimé)** : <min> — **Difficulté (1-5)** : <n>
- **Pour le README** : <1 phrase à réutiliser : point remarquable, difficulté ou fierté>
- **Commit** : <hash ou message>
```

### #1 — 2026-11-28 — Codex / GPT-5 — Phase 0
- **Tâche** : créer les fondations locales du projet, copier le code du cours sans le modifier et afficher un canvas p5 minimal.
- **Fichiers créés** : `index.html`, `config.js`, `sketch.js`, `.gitignore`, `AGENTS.md`, `core/vehicle.js`, `libraries/p5.min.js`, fichiers `.gitkeep` de `entities/`, `systems/`, `assets/` et `docs/traces/`.
- **Fichiers modifiés** : `HANDOVER.md` (état, modèles utilisés et présente entrée) ; `README_SKELETON.md` renommé en `README.md` sans changer son contenu.
- **Comportements touchés** : aucun ; `core/vehicle.js` est une copie identique de `reference/common/vehicle.js`.
- **Paramètres ajoutés dans config.js** : groupes `debug`, `thief`, `obstacles`, `avoid` et `window`.
- **Comment tester** : ouvrir la racine avec Live Server, vérifier le fond sombre plein écran, appuyer sur `D` pour afficher/masquer le FPS, redimensionner la fenêtre et contrôler l'absence d'erreur dans la console.
- **Ça marche** : `node --check` réussit sur les quatre fichiers JavaScript ; la page et tous ses scripts répondent en HTTP 200 depuis un serveur local.
- **Ça ne marche pas / limites** : le rendu et la console n'ont pas pu être observés dans un navigateur depuis cet environnement ; GitHub Pages n'est pas encore déployé.
- **Décisions prises et pourquoi** : seule la bibliothèque `p5.min.js` a été copiée, car aucun son n'est nécessaire en phase 0 ; les dossiers vides possèdent un `.gitkeep` pour rester traçables dans le dépôt.
- **Temps passé (estimé)** : 35 min — **Difficulté (1-5)** : 2
- **Pour le README** : la base du jeu charge localement p5 et conserve intact le `Vehicle` unifié du cours pour éviter toute duplication des steering behaviors.
- **Commit** : `phase0: scaffolding`

## 5. Décisions d'architecture

- Obstacles circulaires (compatibles avec `avoid` du cours).
- Un `BehaviorManager` par véhicule ; les états des gardes changent le profil de comportements.
- `CONFIG` unique dans `config.js`, presets Facile / Normal / Cauchemar.
- Pas de TensorFlow : évolution par ADN (comme l'exemple 8).

## 6. Échecs & leçons (le prof veut voir les versions ratées)

Format :

```markdown
### <date> — <titre court> — Phase <N>
- **Ce qu'on voulait** : ...
- **Ce qui s'est passé** : ... (symptôme visible à l'écran)
- **Cause réelle** : ... (quelle force dominait, quel poids, quel ordre d'appel…)
- **Correction** : ...
- **Trace** : docs/traces/<fichier>.png (ou .mp4)
- **Leçon** : ...
```

(aucune entrée pour l'instant)

## 7. Bugs connus et questions ouvertes

- (aucun)

---

## 8. Rapport pour Claude (modèle que l'agent produit après chaque tâche)

```markdown
## RAPPORT POUR CLAUDE — Phase <N>, tâche <titre>
1. Résumé en 5 lignes de ce qui a été fait.
2. `git diff --stat` (collé tel quel).
3. Extraits de code clés (maximum 80 lignes au total) : la fonction de comportement ou de transition
   ajoutée/modifiée, avec le nom du fichier. Si la tâche touche la machine à états : le tableau des transitions réel.
4. Comportements utilisés et poids (valeurs actuelles de config.js pour cette tâche).
5. Ce qui duplique ou remplace quelque chose de core/vehicle.js (et pourquoi) : « rien » si rien.
6. Comment je l'ai testé + résultat observé (pas seulement « ça marche »).
7. Écarts avec GAME_SPEC.md (ce que j'ai fait différemment, pourquoi).
8. Risques / dette technique / bugs connus.
9. Questions pour l'utilisateur ou pour Claude.
10. Prochain prompt suggéré (prêt à coller).
```

Ce que Claude vérifie à chaque rapport : exactitude du steering (force = vitesse désirée − vitesse actuelle, limitée), absence de doublons avec `Vehicle`, cohérence des poids entre états, lisibilité du debug, équilibre du jeu, et ce que tu pourras expliquer au prof.

---

## 9. Journal personnel (pour le README)

À remplir par l'utilisateur, une ligne par session :

| Date | Durée | Ce que j'ai fait | Ce qui m'a bloqué | Ce que j'ai compris |
|---|---|---|---|---|
| | | | | |
