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

- Phase en cours : **J2 — patrouille, déploiement, son et timing**
- Dernière tâche terminée : retour aux dimensions HUD pré-b1c8571, sans annuler les corrections de patrouille/admin, l'audio ni les timers
- Prochaine tâche suggérée : préparer les livrables de phase 8 (README, vidéo et traces)
- Lien du jeu prévu : `https://safiatirar.github.io/night-heist/` (pas encore confirmé en production)
- Lien de la vidéo : —
- IDE utilisé : —
- Modèles d'IA utilisés (à compléter au fil du temps) : Codex (GPT-5), fondations des phases 0 à 4

## 3. Roadmap

- [x] Phase 0 — Préparation (repo, Pages, docs)
- [x] Phase 1 — Noyau jouable (Thief, obstacles, debug, admin minimal)
- [x] Phase 2 — Garde en patrouille (follow, separate, cône de vision)
- [x] Phase 3 — Machine à états + BehaviorManager + bruit
- [x] Phase 4 — Boucle de jeu complète et progression sur 5 niveaux
- [x] Phase 4.5 — Progression, équilibrage, sprint et poursuite ajustée
- [ ] Phase 5 — Caméras faites ; chiens et coordination (`offsetPursue`) restent à faire
- [ ] Phase 6 — Évolution des gardes (ADN) — non fait, piste d'amélioration
- [x] Phase 7 — Finition minimum (son, lumière, menu, animation et particules)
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

### #29 — 2026-12-01 — Copilot SDK — Phase J2 — Dimensions HUD
- **Tâche** : restaurer les dimensions et tailles de texte d'avant `b1c8571`, sans revenir sur le code actuel de l'interface.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `config.js` (échelle 1, barre 52 px, seuil compact 900 px, mur 64 px), `systems/hud.js` (tailles/espacements d'origine et répartition qui réserve les commandes audio), `tools/pages_smoke_test.mjs` (mesures de 800 à 1920 px), `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun steering; la marge jouable haute reste à 116 px.
- **Paramètres restaurés dans config.js** : `ui.scale=1`, `ui.hudHeight=52`, `ui.compactWidth=900`, `art.wallHeight=64`. Polices compactes/standard : valeurs 12/14 px, libellés 8 px, icônes 12/15 px, jauge 8 px et 56/92 px de largeur.
- **Comment tester** : `python3 -m http.server 8001 --bind 127.0.0.1`, puis `node tools/pages_smoke_test.mjs 'http://127.0.0.1:8001/?level=1' 'http://127.0.0.1:8001/?admin=1&level=1'`; vérifier les largeurs 800, 900, 1017, 1288 et 1920 px.
- **Ça marche** : le test confirme l'échelle 1, les anciennes tailles, HUD+mur = 116 px, aucun slot ne chevauche les commandes audio, 44/44 sprites et aucune erreur console/requête. Capture en jeu inspectée à 1017×660 : ligne supérieure visible, texte du HUD lisible.
- **Ça ne marche pas / limites** : aucune régression observée aux cinq largeurs mesurées; le mixage et les autres éléments du jeu restent inchangés.
- **Décisions prises et pourquoi** : l'opacité actuelle et les espacements propres aux boutons audio sont conservés; les slots se réduisent proportionnellement pour garder la barre lisible et laisser la place aux contrôles ajoutés après l'ancienne version.
- **Temps passé (estimé)** : 25 min — **Difficulté (1-5)** : 2
- **Pour le README** : la barre retrouve sa hauteur et sa typographie d'origine sans perdre les contrôles ajoutés depuis.
- **Commit** : `fix: restore pre-b1 HUD sizing`

### #28 — 2026-12-01 — Copilot SDK — Phase J2 — Timing
- **Tâche** : raccourcir les cinq limites de temps d'environ 18 % et rendre le compte à rebours critique plus visible.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `config.js` (limites 148/135/123/111/98 s et seuils/effets), `systems/hud.js` (pulsation et clignotement du temps critique), `tools/pages_smoke_test.mjs` (vérifie la réduction et les deux niveaux d'alerte), `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun steering ; affichage et seuils du chronomètre seulement.
- **Paramètres ajoutés dans config.js** : alerte à 35 s, critique à 15 s, taille/force/fréquence de pulsation du texte; valeurs réglables dans `CONFIG.time`.
- **Comment tester** : `python3 -m http.server 8001 --bind 127.0.0.1`, puis `node tools/pages_smoke_test.mjs 'http://127.0.0.1:8001/?level=1' 'http://127.0.0.1:8001/?admin=1&level=1'`.
- **Ça marche** : le test confirme des réductions de 17,8–18,3 %, l'avertissement agrandi et le texte critique pulsé, sans erreur console ni requête échouée.
- **Ça ne marche pas / limites** : aucun défaut observé ; le réglage de difficulté reste centralisé dans `CONFIG`.
- **Décisions prises et pourquoi** : la zone critique commence à 15 s et le texte pulse au-dessus de l'agrandissement d'avertissement, afin de rester lisible tout en signalant l'urgence.
- **Temps passé (estimé)** : 20 min — **Difficulté (1-5)** : 2
- **Pour le README** : la pression augmente en fin de partie avec des délais réduits d'environ 18 % et un compte à rebours animé.
- **Commit** : `feat: procedural audio and challenge timing`

### #27 — 2026-12-01 — Copilot SDK — Phase J2 — Son
- **Tâche** : créer une introduction musicale procédurale au clic, une ambiance liée à l'alerte et des contrôles de volume/muet.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `systems/audioManager.js` (nappe grave, crescendo, pulsation, tension et stingers), `systems/menuScreen.js` (écran « cliquez pour commencer » et contrôles audio), `ui/uiLayer.js` (volume et muet en partie), `config.js` (paramètres audio), `tools/pages_smoke_test.mjs`, `tools/smoke_test.mjs`, `docs/ai-assets/CREDITS.md`, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun steering.
- **Paramètres ajoutés dans config.js** : durée/crescendo/fréquence/rythme de l'introduction, gains de tension, volume et pas de réglage, sons d'événements.
- **Comment tester** : `python3 -m http.server 8001 --bind 127.0.0.1`, puis `node tools/pages_smoke_test.mjs 'http://127.0.0.1:8001/?level=1' 'http://127.0.0.1:8001/?admin=1&level=1'`; cliquer « CLIQUEZ POUR COMMENCER », puis tester +/− et mute.
- **Ça marche** : aucun contexte audio avant l'interaction; l'intro démarre au clic, joue ses pulsations/crescendo, puis passe au jeu. Volume et mute sont vérifiés en mode joueur et admin, sans erreur console. Aucun asset audio externe n'est utilisé.
- **Ça ne marche pas / limites** : le test headless confirme l'API et les contrôles, pas le mixage subjectif sur haut-parleurs réels.
- **Décisions prises et pourquoi** : synthèse Web Audio, sans dépendance ni licence audio tierce ; l'AudioContext est initialisé depuis le geste utilisateur exigé par les navigateurs.
- **Temps passé (estimé)** : 35 min — **Difficulté (1-5)** : 3
- **Pour le README** : une nappe et une pulsation évoluent avec l'alerte sans charger de fichiers audio externes.
- **Commit** : `feat: procedural audio and challenge timing`

### #26 — 2026-12-01 — Copilot SDK — Déploiement
- **Tâche** : masquer l'administration et le debug pour les joueurs et les autoriser seulement via `?admin=1`.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `config.js` (unique `CONFIG.ADMIN` lu au chargement), `systems/adminPanel.js` (aucun panneau/slider côté joueur), `sketch.js` (raccourcis D/A gated), `systems/menuScreen.js` (aide conditionnelle), `entities/guard.js` (couleur du vecteur topWall en debug), `tools/pages_smoke_test.mjs`, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun steering ; `Vehicle.debug` est désactivé au démarrage côté joueur.
- **Paramètres ajoutés dans config.js** : `CONFIG.ADMIN`, vrai uniquement si le paramètre URL `admin` vaut exactement `1`.
- **Comment tester** : `node tools/pages_smoke_test.mjs 'http://127.0.0.1:8000/?level=1' 'http://127.0.0.1:8000/?admin=1&level=1'`.
- **Ça marche** : mode joueur `CONFIG.ADMIN=false`, 0 curseur, D/A sans effet ; mode admin `CONFIG.ADMIN=true`, 108 curseurs, D/A actifs. Les 44 sprites chargent dans chaque mode, partie/pause/reprise et AudioContext passent sans erreurs ni requêtes échouées.
- **Ça ne marche pas / limites** : l'administration dépend du paramètre d'URL au démarrage ; enlever `?admin=1` et recharger rétablit le mode joueur.
- **Décisions prises et pourquoi** : un seul booléen est calculé dans `config.js`; les commandes et éléments DOM admin ne sont pas créés/activés côté joueur, plutôt que d'être seulement masqués visuellement.
- **Temps passé (estimé)** : 20 min — **Difficulté (1-5)** : 2
- **Pour le README** : l'URL de présentation reste propre, et le professeur retrouve les outils via `?admin=1`.
- **Commit** : `fix: gate admin and debug behind admin query`

### #25 — 2026-12-01 — Copilot SDK — J2
- **Tâche** : assurer le tour complet de patrouille, conserver le waypoint propre à chaque garde après une poursuite et éviter les retours bloqués.
- **Fichiers créés** : `tools/guard_return_test.mjs`.
- **Fichiers modifiés** : `config.js` (waypoint, profils de patrouille/séparation), `entities/guard.js` (curseur persistant et récupération sur immobilité réelle), `systems/levelManager.js` (routes sous la marge jouable), `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : PATROL `follow:1.5`, `arrive:1`, `separate:1.6`, `avoid:3`; SEARCH `separate:1`; RETURN `separate:1.3`. `Vehicle.follow`, `arrive` et `separate` restent appelés, sans copie de leur implémentation.
- **Paramètres ajoutés dans config.js** : `guard.waypointArrivalDistance = 12`; le blocage est mesuré sous `stuckImmobileRatio` et saute `stuckPathSkipPoints` sur la route propre au garde.
- **Comment tester** : `node tools/guard_return_test.mjs`, puis `node tools/guard_stuck_test.mjs`.
- **Ça marche** : le test de retour passe (les deux gardes reprennent PATROL sans changer de route ni perdre leur index au retour) ; sur 5 niveaux, tous les gardes couvrent les 8 secteurs, font au moins 1,55 tour en 180 s, les niveaux restent valides et le smoke test ne relève pas d'erreur console.
- **Ça ne marche pas / limites** : les points de patrouille historiques peuvent être sous le HUD sur une fenêtre basse ; ils sont maintenant remontés au minimum à `playableTop() + pathSafetyMargin`.
- **Décisions prises et pourquoi** : les logs temporaires (route/waypoint/état/distance/vitesse) ont montré un garde en RETURN à 32–37 px du chemin, vitesse quasi nulle, alors que le seuil d'impasse ignorait les cibles à moins de 40 px ; les niveaux affichaient aussi un chemin à 81,8 px sous une limite jouable de 116 px. `follow()` ne propulse pas un garde déjà dans son corridor et PATROL n'activait pas `arrive`; le retour au point le plus proche faisait en outre converger les gardes. Chaque garde conserve donc son index, cible ses waypoints dans l'ordre, et n'avance le curseur qu'à l'arrivée ou après immobilité prolongée.
- **Temps passé (estimé)** : 45 min — **Difficulté (1-5)** : 4
- **Pour le README** : chaque garde reprend sa propre ronde après une poursuite et ne reste plus prisonnier d'un waypoint inaccessible.
- **Commit** : `fix: persistent guard patrol waypoints and return`

### #24 — 2026-11-30 — Codex / GPT-5 — J1
- **Tâche** : empêcher les gardes de rester collés aux vitrines et rendre entièrement visible la vitrine haute du niveau 1.
- **Fichiers créés** : `tools/guard_stuck_test.mjs`, captures `docs/traces/j1-{before,after}-top-display*.png`.
- **Fichiers modifiés** : `config.js`, `core/path.js`, `entities/guard.js`, `systems/levelManager.js`, `systems/hud.js`, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun comportement de `Vehicle` réécrit ; profils existants pilotés par `BehaviorManager.setProfile/changeWeight` pendant le déblocage.
- **Paramètres ajoutés dans config.js** : cibles +6 px hors zone d'évitement ; blocage 25 %/1,5 s, avoid ×0,5 et wander 0,6 pendant 1 s, saut à 3 s ; marges chemin 10 px/vitrine 40 px et HUD 8 px.
- **Comment tester** : serveur sur le port 8000, puis `node tools/guard_stuck_test.mjs` et `node tools/smoke_test.mjs` avant chaque push.
- **Ça marche** : cinq niveaux valides ; 180 s/niveau, lenteur maximale 1,917 s ; 20 scénarios vitrines, immobilité maximale 2 s ; collecte N1 4/4 ; sommet du sprite à 109,17 px pour un minimum de 72 aux largeurs 900/1288/1920 ; 133,71 FPS au test J1, 130,21 FPS au smoke test et aucune erreur console.
- **Ça ne marche pas / limites** : à 1288×941, le déplacement N1 requis pour cumuler visibilité et 96 px de séparation est 73,4 px ; 60 px laisseraient 12,5 px de déficit, donc cette seule correction dépasse la borne demandée.
- **Décisions prises et pourquoi** : toutes les cibles d'enquête, dernière vue et retour sont reprojetées avec `findProjection`; une enquête arrivée n'est plus prolongée indéfiniment par le même bruit ; le validateur inclut vitrines, sprite et flood fill.
- **Temps passé (estimé)** : 120 min — **Difficulté (1-5)** : 5
- **Pour le README** : les gardes détectent maintenant une impasse de steering et se dégagent sans nouveau comportement ni modification du noyau du cours.
- **Commit** : `fix: guards no longer stick to display cases + visible top display + stuck test`

### #23 — 2026-11-30 — Codex / GPT-5 — Livrables
- **Tâche** : préparer le dépôt pour une publication GitHub Pages depuis la racine sans modifier le jeu.
- **Fichiers créés** : `.nojekyll`, `tools/pages_smoke_test.mjs`.
- **Fichiers modifiés** : `README.md` (procédure exacte et URL prévue), `HANDOVER.md` (état, roadmap et journal).
- **Comportements touchés** : aucun ; gameplay, collisions, rendu, steering et `core/vehicle.js` inchangés.
- **Paramètres ajoutés dans config.js** : aucun.
- **Comment tester** : servir le dépôt à la racine et depuis son parent, puis lancer `node tools/pages_smoke_test.mjs http://127.0.0.1:8000/ http://127.0.0.1:8001/night-heist/`.
- **Ça marche** : les deux URL chargent 44/44 sprites ; menu, commandes, niveau 1, pause/reprise et son après interaction sont validés ; aucune erreur console, requête échouée ni 404.
- **Ça ne marche pas / limites** : l'URL publique reste à activer dans Settings → Pages et n'est donc pas encore annoncée comme effectivement publiée.
- **Décisions prises et pourquoi** : publication directe de `main`/`/(root)` puisque `index.html` est à la racine et tous les chemins d'exécution sont relatifs ; aucun workflow ni duplication nécessaire.
- **Temps passé (estimé)** : 40 min — **Difficulté (1-5)** : 2
- **Pour le README** : Night Heist est publiable comme site statique autonome sous l'URL de projet GitHub Pages.
- **Commit** : `chore: prepare GitHub Pages deployment`

### #22 — 2026-11-30 — Codex / GPT-5 — I2
- **Tâche** : agrandir la barre HUD et toute l'interface sans modifier la zone jouable ni les données des niveaux.
- **Fichiers créés** : captures DPR 2 `docs/traces/i2-{before,after}-{900,1288,1920}.png` et comparaison `docs/traces/hud-before-after.png`.
- **Fichiers modifiés** : `config.js`, `systems/hud.js`, `ui/uiLayer.js`, `ui/endScreen.js`, `systems/menuScreen.js`, `systems/adminPanel.js`, `sketch.js`, `tools/smoke_test.mjs`, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun ; `core/vehicle.js`, les forces et les points de niveaux sont inchangés.
- **Paramètres ajoutés dans config.js** : `ui.scale`, clé locale de persistance et plage Admin 0–1,8 ; HUD 52 → 64 px, mur 64 → 52 px, somme 116 px inchangée.
- **Comment tester** : niveau 2 aux largeurs 900/1288/1920 ; utiliser `+`/`-`, cliquer pause/son puis lancer `node tools/smoke_test.mjs`.
- **Ça marche** : valeurs 14 → 26,16 px et libellés 8 → 12,08 px à 1288 ; jauges 150,94 × 14,09 px ; cinq niveaux valides, aucun chevauchement ni erreur console, 159,66 FPS N5.
- **Ça ne marche pas / limites** : le titre est masqué jusqu'à 1400 px pour garantir les jauges de 150 px sans réduire les textes.
- **Décisions prises et pourquoi** : contenu statique mis en cache ; valeurs/jauges seules restent dynamiques ; l'échelle automatique est bornée et le réglage manuel est persisté en `localStorage` avec `try/catch`.
- **Temps passé (estimé)** : 90 min — **Difficulté (1-5)** : 4
- **Pour le README** : le HUD garde une marge jouable fixe tout en adaptant sa lisibilité à la largeur de l'écran.
- **Commit** : `ui: larger readable HUD (scale, sizes, layout)`

### #21 — 2026-11-30 — Codex / GPT-5 — I1
- **Tâche** : refaire toute l'interface d'après les quatre maquettes validées sans toucher aux règles de jeu.
- **Fichiers créés** : `ui/uiButton.js`, `ui/endScreen.js`, `ui/uiLayer.js`, `assets/sprites/menu_bg.png`, captures `docs/traces/i1-*.png` et `docs/traces/compare-ui.png`.
- **Fichiers modifiés** : `config.js`, `index.html`, `sketch.js`, HUD/menu/niveau/admin/audio, renderer du sol, pipeline sprites, smoke test, crédits, roadmap et présent journal.
- **Comportements touchés** : aucun comportement de steering réécrit ; seule la limite haute appelle désormais la même force avec `hudHeight + wallHeight`.
- **Paramètres ajoutés dans config.js** : groupe `CONFIG.ui` et plages Admin `hudHeight`, `hudOpacity`, `helpDuration`, `panelBlur`; mur 88 → 64 px.
- **Comment tester** : menu puis JOUER/COMMANDES/SON ; en jeu cliquer PAUSE/SON et vérifier l'absence de sprint ; forcer victoire/échec ; tester Entrée, R, P, M, V, D, L, A ; exécuter `node tools/smoke_test.mjs`.
- **Ça marche** : cinq niveaux valides sans avertissement, clic JOUER testé, panneaux et records testés, aucune erreur console, capacité N5 mesurée à 153,35 FPS par `redraw()` synchrone.
- **Ça ne marche pas / limites** : les emblèmes et ornements restent plus simples que les maquettes ; le flou est simulé par couche sombre et ombre douce.
- **Décisions prises et pourquoi** : UI en coordonnées écran ; `UiLayer` centralise les clics ; records isolés dans `localStorage`; marge haute partagée par tous les véhicules.
- **Temps passé (estimé)** : 170 min — **Difficulté (1-5)** : 5
- **Pour le README** : l'interface p5 reprend une direction artistique bleu nuit/or et protège le gameplay grâce à un hit-test central.
- **Commit** : `ui: HUD bar, menu, end screens per validated mockups`

### #20 — 2026-11-30 — Codex / GPT-5 — H1
- **Tâche** : supprimer les vitrines décoratives trompeuses et donner aux alertes caméra des conséquences mesurables et lisibles.
- **Fichiers créés** : `tools/audit_h1.mjs`, `tools/smoke_test.mjs`, `docs/traces/h1-n1-loot.png`, `docs/traces/h1-n3-camera-alert.png`.
- **Fichiers modifiés** : `config.js`, `systems/levelManager.js`, `render/propRenderer.js`, `entities/securityCamera.js`, `systems/lightingSystem.js`, `systems/hud.js`, `systems/adminPanel.js`, `sketch.js`, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun steering behavior ; gameplay modifié seulement pour la détection, la propagation et le saut d'alerte des caméras.
- **Paramètres ajoutés dans config.js** : aura/éclat du butin, rayon de vitrine, courbe et seuil caméra, rayon 504, saut 0,15, durées/couleurs des feedbacks.
- **Comment tester** : N1 doit afficher quatre vitrines auréolées ; N3 traverser une caméra en marche/Shift/sprint, puis observer le garde, le bandeau, le marqueur et D/A.
- **Ça marche** : cinq niveaux valides, 20 butins atteignables et vitrines vidées, marche 0,983 s → alarme, Shift → aucune, sprint 0,017 s → alarme, garde 278→20 px, N5 59,96 FPS, aucune erreur.
- **Ça ne marche pas / limites** : restitution sonore à confirmer sur haut-parleurs réels ; le test headless vérifie les événements, pas la perception du volume.
- **Décisions prises et pourquoi** : les meubles décoratifs gardent leur rayon mais changent de kind ; la caméra copie la position et ne pilote jamais directement le mouvement du garde.
- **Temps passé (estimé)** : 120 min — **Difficulté (1-5)** : 5
- **Pour le README** : une caméra déclenche désormais une enquête réelle vers une position figée, avec feedback complet, tandis que chaque vitrine signale un vrai butin.
- **Commit** : `fix: remove decoy display cases + loot aura + camera alert propagation and feedback`

### #19 — 2026-11-30 — Codex / GPT-5 — G2
- **Tâche** : intégrer les sprites directionnels des personnages, leurs états visuels et les faisceaux ambrés sans changer le gameplay.
- **Fichiers créés** : huit originaux personnage dans `assets/raw/`, quatorze PNG préparés dans `assets/sprites/`, notes source dans `docs/ai-assets/`, `tools/capture_g2.mjs`, captures `g2-n3.png` et `g2-n5.png`.
- **Fichiers modifiés** : `tools/prepare_sprites.py`, `tools/sprites.json`, `assets/sprites/manifest.json`, `render/characterRenderer.js`, `systems/lightingSystem.js`, `systems/adminPanel.js`, `systems/particleSystem.js`, `entities/guard.js`, `config.js`, `sketch.js`, `docs/ai-assets/CREDITS.md`, `docs/traces/compare-n1.png`, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun steering behavior, poids, collision, vitesse ou calcul de vision modifié.
- **Paramètres ajoutés dans config.js** : taille/cadence/hystérésis/ancrage des personnages, offsets de lampe, intensité des faisceaux et options de sprint visuelles.
- **Comment tester** : jouer N1/N3/N5, tourner aux diagonales, marcher de profil, maintenir Shift/X, forcer les états avec D+2/3/4, retirer un PNG, puis basculer V/D/L/A.
- **Ça marche** : 14 sprites à frange 0 %, planches séparées par composantes, échelle fixe/marche identique, fallback et quatre modes validés, aucune erreur console, N5 à 59,99 FPS headless.
- **Ça ne marche pas / limites** : poussière et copies de sprint désactivées pour tenir 55 FPS ; la lentille down/right est sous la moitié de l'image source, contrairement à l'hypothèse du prompt.
- **Décisions prises et pourquoi** : l'origine lumineuse suit le manifeste, mais la vision reste centrée sur la position logique ; les jauges sont remontées au-dessus des sprites.
- **Temps passé (estimé)** : 145 min — **Difficulté (1-5)** : 5
- **Pour le README** : les personnages utilisent des vues directionnelles et des cycles de marche alignés, tandis que les faisceaux partent visuellement de la lampe sans altérer la détection.
- **Commit** : `art: sprite characters + amber beams`

### #18 — 2026-11-30 — Codex / GPT-5 — G1
- **Tâche** : intégrer le pack de sprites à la direction artistique validée, avec fallback procédural et gameplay inchangé hors exceptions autorisées.
- **Fichiers créés** : `tools/prepare_sprites.py`, `tools/sprites.json`, `render/spriteLibrary.js`, `assets/sprites/`, `docs/ai-assets/CREDITS.md`, `docs/traces/compare-n1.png`, `docs/traces/g1-n3.png`, `docs/traces/g1-n5.png`.
- **Fichiers modifiés** : `AGENTS.md`, `README.md`, `config.js`, `index.html`, `sketch.js`, renderers, `entities/thief.js`, `entities/guard.js`, `entities/loot.js`, systèmes de niveau/admin/lumière, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : ajout d'une force de marge haute pour voleur/gardes ; steering et collisions existants inchangés.
- **Paramètres ajoutés dans config.js** : dalles 160 px, luminosité 1,35, joints 0,14, mur 88 px plafonné à 11 %, baseOffset 0,30, plafond ×2,2, `displayReach=34`.
- **Comment tester** : N1/N3/N5, passer devant/derrière un meuble, voler chaque diamant, basculer V/D/L/A et retirer temporairement un PNG pour vérifier le fallback.
- **Ça marche** : 14 sources préparées, franges 0 %, pack 5,74 Mo, cinq niveaux validés, mur raccordable à 0,80 %, captures inspectées sans exception.
- **Ça ne marche pas / limites** : 52,58 FPS headless N5 ; ondulations et reflets dynamiques désactivés, personnages encore procéduraux.
- **Décisions prises et pourquoi** : collision/occultation sur l'emprise ronde, hauteur seulement visuelle ; tri par y ; vitrines = obstacles ; sol composé en cache ; sprites autorisés et crédités.
- **Temps passé (estimé)** : 130 min — **Difficulté (1-5)** : 5
- **Pour le README** : le décor emploie des sprites documentés tandis que collisions, lumière et modes V/D restent pilotés par le code.
- **Commit** : `art: sprite-based rendering (props, floor, wall, displays)`

### #17 — 2026-11-29 — Codex / GPT-5 — F1
- **Tâche** : renforcer l'identité musée et la lisibilité avec un relief 2.5D strictement aligné sur les obstacles réels.
- **Fichiers créés** : `entities/dustParticle.js`.
- **Fichiers modifiés** : `config.js`, `index.html`, `render/floorRenderer.js`, `render/propRenderer.js`, `render/characterRenderer.js`, `systems/lightingSystem.js`, `systems/adminPanel.js`, `sketch.js`, `HANDOVER.md`.
- **Comportements touchés** : aucun comportement de `Vehicle`, déplacement, collision ou valeur de gameplay modifié.
- **Paramètres ajoutés dans config.js** : relief `0,20 × r_pourDessin`, opacité de grille 0,30, inclinaison 0,90, ressort du sac et poussière réglable (désactivée par défaut après mesure headless insuffisante).
- **Comment tester** : comparer N1/N3/N5 sans debug, tourner puis sprinter avec le voleur, ouvrir A > Rendu, et basculer V/D/L.
- **Ça marche** : captures headless N1/N3/N5 inspectées ; sept types en relief, tapis plats et identité murale visibles ; contrôle pixel maximal `0,863 × r_pourDessin`, aucune erreur console.
- **Ça ne marche pas / limites** : le navigateur headless de contrôle plafonne à 25,95 FPS en N5 ; poussière désactivée, mesure à confirmer dans un navigateur interactif.
- **Décisions prises et pourquoi** : les motifs traversables n'ont ni hauteur ni ombre ; le cache porte tout le décor statique, seules l'eau, le verre et les silhouettes sont animés.
- **Temps passé (estimé)** : 95 min — **Difficulté (1-5)** : 5
- **Pour le README** : Légende — seuls les volumes en relief sont des obstacles réels ; tapis et motifs sont traversables, tandis que butin et sortie pulsent dans leur halo.
- **Commit** : `art: 2.5D relief + museum identity + readability + light animations`

### #16 — 2026-11-29 — Codex / GPT-5 — E2
- **Tâche** : ajouter des caméras murales balayantes aux niveaux 3 à 5 sans nouvelle mécanique annexe.
- **Fichiers créés** : `entities/securityCamera.js`, `systems/detectionSystem.js`.
- **Fichiers modifiés** : `config.js`, `index.html`, `entities/guard.js`, `render/propRenderer.js`, `systems/levelManager.js`, `systems/lightingSystem.js`, `systems/audioManager.js`, `systems/adminPanel.js`, `systems/gameState.js`, `sketch.js`, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun comportement de `Vehicle` modifié ; le balayage est une oscillation d'angle et la jauge commune conserve les calculs existants du garde.
- **Paramètres ajoutés dans config.js** : `camera` (remplissage 0,65/s, cooldown 5 s, rayon d'alerte 360 px, saut 0,12, vitesse de balayage 1), données 0/0/1/2/3 caméras et sons dédiés.
- **Comment tester** : ouvrir N3 à N5, traverser un faisceau avec/sans Shift, se masquer derrière un meuble, observer le garde proche et les vues D/V/A.
- **Ça marche** : cinq validations géométriques passent sans avertissement ni cas limite ; alerte figée, saut global, garde proche, occlusion et cooldown vérifiés ; N5 à 60,11 FPS.
- **Ça ne marche pas / limites** : équilibre humain complet des routes N3 à N5 et restitution sonore sur haut-parleurs non testés.
- **Décisions prises et pourquoi** : le point d'enquête est copié dans l'événement ; la détection est extraite dans un système partagé pour éviter deux jauges divergentes.
- **Temps passé (estimé)** : 75 min — **Difficulté (1-5)** : 5
- **Pour le README** : les caméras murales éclairent et surveillent les passages, mais les meubles coupent réellement leur ligne de vue.
- **Commit** : `feat: security cameras (levels 3-5)`

### #15 — 2026-11-29 — Codex / GPT-5 — E1
- **Tâche** : ajouter la pression du temps et une progression de vitesse lisible sans nouvelle mécanique annexe.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `config.js`, `entities/thief.js`, `sketch.js`, `systems/gameState.js`, `systems/levelManager.js`, `systems/hud.js`, `systems/audioManager.js`, `systems/menuScreen.js`, `systems/adminPanel.js`, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun comportement de `Vehicle` modifié ; seul le plafond appliqué aux vitesses de poursuite existantes varie par niveau.
- **Paramètres ajoutés dans config.js** : limites 180/165/150/135/120 s, `time.scale=1`, vitesses 1/1,05/1,10/1,18/1,25 et `chaseCapRatio` 0,95/0,95/0,95/1/1,05.
- **Comment tester** : jouer/pause/reprendre/reset, forcer le timer à 31 puis 11 s via Admin/debug, maintenir X puis Shift, et comparer N1/N5.
- **Ça marche** : seuils 30/10/0 et événements vérifiés, pause/reset/timeScale testés, X donne 6 px/frame, plafond global testé à 4,4 ; N5 à 59,92 FPS sans debug.
- **Ça ne marche pas / limites** : équilibre humain complet des cinq limites de temps non testé en partie réelle.
- **Décisions prises et pourquoi** : le cap de poursuite part toujours des 4 px/frame de marche normale ; le sprint à 6 reste l'outil temporaire d'évasion.
- **Temps passé (estimé)** : 55 min — **Difficulté (1-5)** : 4
- **Pour le README** : cinq chronomètres et cinq plafonds de poursuite font monter la pression sans rendre le sprint permanent.
- **Commit** : `feat: level timers + guard speed progression + sprint key`

### #14 — 2026-11-29 — Codex / GPT-5 — Phase 7
- **Tâche** : rendre immédiatement lisibles le musée, les meubles, les personnages et la sortie hors des faisceaux.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `config.js`, `systems/lightingSystem.js`, `render/floorRenderer.js`, `render/propRenderer.js`, `render/characterRenderer.js`, `entities/exitZone.js`, `systems/adminPanel.js`, `HANDOVER.md`.
- **Comportements touchés** : aucun ; détection, collisions, forces et rayons logiques inchangés.
- **Paramètres modifiés dans config.js** : obscurité globale 0,62, ambiance 0,35 bleu nuit, niveaux 0,55→0,75, murs 28 px, personnages ×1,5, ombres projetées 0,42.
- **Comment tester** : comparer les captures N1/N3/N5, observer chaque meuble hors lumière, basculer V/D/L, ouvrir la sortie et vérifier A > Rendu.
- **Ça marche** : trois captures PNG inspectées, thèmes et meubles lisibles, cadenas/porte ouverte distincts, détails automatiques conservés ; N5 à 60,11 FPS sans debug, aucune exception.
- **Ça ne marche pas / limites** : toutes les transitions visuelles n'ont pas été jouées manuellement du début à la fin sur chaque niveau.
- **Décisions prises et pourquoi** : teinte ambiante séparée de l'opacité d'ombre ; agrandissement limité au renderer des personnages.
- **Temps passé (estimé)** : 55 min — **Difficulté (1-5)** : 4
- **Pour le README** : une passe de lisibilité conserve l'atmosphère nocturne tout en rendant meubles, personnages et sortie identifiables hors des faisceaux.
- **Commit** : `art: readability pass (lighting, props, characters, door)`

### #13 — 2026-11-29 — Codex / GPT-5 — Phase 7
- **Tâche** : remplacer les symboles par un musée nocturne illustré entièrement en primitives p5.js.
- **Fichiers créés** : `render/floorRenderer.js`, `render/propRenderer.js`, `render/characterRenderer.js`.
- **Fichiers modifiés** : `config.js`, `index.html`, `sketch.js`, `entities/obstacle.js`, `entities/loot.js`, `entities/exitZone.js`, `entities/coin.js`, `entities/thief.js`, `entities/guard.js`, `systems/levelManager.js`, `systems/adminPanel.js`, `systems/hud.js`, `HANDOVER.md`.
- **Comportements touchés** : aucun ; collisions, forces, états et détection inchangés, seuls `show()` et les caches de rendu évoluent.
- **Paramètres ajoutés dans config.js** : thèmes `museum/manor/vault`, palettes et groupe `art`, plus les plages Admin de rendu.
- **Comment tester** : comparer N1/N3/N5, sprinter et maintenir Shift, forcer CHASE/SEARCH, ramasser le butin, ouvrir la sortie, puis basculer V et D.
- **Ça marche** : caches sol/murs et mobilier actifs, six types de meubles, quatre butins, porte à deux états, personnages animés et panneau debug défilant ; N5 à 60,10 FPS sans debug, aucune exception.
- **Ça ne marche pas / limites** : toutes les animations n'ont pas été parcourues manuellement pendant une partie complète sur chacun des cinq niveaux.
- **Décisions prises et pourquoi** : murs limités à 24 px dans la marge boundaries de 36 px ; D force le schéma, V conserve l'ancien rendu à la demande.
- **Temps passé (estimé)** : 110 min — **Difficulté (1-5)** : 5
- **Pour le README** : À cette étape, tout le rendu était dessiné par code ; G1 ajoute ensuite des sprites documentés et conserve V pour le schéma procédural.
- **Commit** : `feat: illustrated rendering (floor, props, characters, HUD)`

### #12 — 2026-11-29 — Codex / GPT-5 — Phase 7
- **Tâche** : ajouter l'éclairage sombre, les animations procédurales et les particules sans modifier le gameplay.
- **Fichiers créés** : `systems/lightingSystem.js`, `systems/particleSystem.js`, `entities/particle.js`.
- **Fichiers modifiés** : `config.js`, `entities/thief.js`, `entities/guard.js`, `index.html`, `sketch.js`, `systems/adminPanel.js`, `systems/levelManager.js`, `ROADMAP.md`, `HANDOVER.md`.
- **Comportements touchés** : aucun comportement de `Vehicle` modifié ; `Particle` freine uniquement via `applyForce()` puis `update()`.
- **Paramètres ajoutés dans config.js** : groupes `lighting`, `anim`, `particles` et plages Admin associées.
- **Comment tester** : jouer au N5, presser D/L, forcer SEARCH, sprinter, déclencher butin/ping/capture/victoire, redimensionner et ouvrir A.
- **Ça marche** : buffer 0,5 reconstruit au resize, obscurité debug à 30 %, quatre rafales vérifiées, `facing` inchangé par l'oscillation SEARCH, aucune exception ; N5 à 60,00 FPS avec cinq gardes et ombres.
- **Ça ne marche pas / limites** : perception visuelle sur l'écran final et parcours manuel complet à valider ; encerclement et évolution non faits.
- **Décisions prises et pourquoi** : acteurs au-dessus de l'ombre pour l'équité ; ombres activées par défaut après mesure à 60 FPS.
- **Temps passé (estimé)** : 85 min — **Difficulté (1-5)** : 5
- **Pour le README** : l'éclairage, les halos, les ombres et toutes les particules restent calculés en temps réel, indépendamment des sprites décoratifs ajoutés en G1.
- **Commit** : `feat: dark lighting + procedural animation + particles`

### #11 — 2026-11-29 — Codex / GPT-5 — Phase 7
- **Tâche** : ajouter la finition D2a sans nouvelle mécanique ni modification des valeurs de gameplay.
- **Fichiers créés** : `systems/audioManager.js`, `systems/menuScreen.js`, `systems/screenShake.js`.
- **Fichiers modifiés** : `AGENTS.md`, `config.js`, `index.html`, `sketch.js`, `systems/adminPanel.js`, `systems/gameState.js`, `systems/hud.js`, `systems/levelManager.js`, `HANDOVER.md` ; `ROADMAP.md` ajouté au suivi.
- **Comportements touchés** : aucun comportement de `Vehicle` modifié.
- **Paramètres ajoutés dans config.js** : groupes `audio`, `menu`, `feedback` et plages Admin volume/tremblement/vignette.
- **Comment tester** : recharger, cliquer JOUER, provoquer INVESTIGATE/CHASE, lancer une pièce, ramasser le butin, presser P puis M et ajuster « Son et effets » avec A.
- **Ça marche** : audio absent avant JOUER puis contexte actif, pause/muet opérationnels, aucun sprint/pièce parasite, événements et shake testés sans exception ; niveau 5 sans debug à 59,99 FPS sur 5 s.
- **Ça ne marche pas / limites** : perception et équilibre sonore à valider sur haut-parleurs réels ; aucun éclairage D2b ajouté.
- **Décisions prises et pourquoi** : l'audio ne connaît que `gameEvents`, afin de garder les entités indépendantes de Web Audio et de centraliser le mute/cooldown.
- **Temps passé (estimé)** : 75 min — **Difficulté (1-5)** : 5
- **Pour le README** : Tous les sons sont synthétisés par code (Web Audio API), aucun asset externe.
- **Commit** : `feat: menu + procedural audio + screen shake + vignette`

### #10 — 2026-11-29 — Codex / GPT-5 — Phase 5
- **Tâche** : donner au voleur une fenêtre d'évasion sans affaiblir durablement la poursuite.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `config.js`, `entities/thief.js`, `entities/guard.js`, `sketch.js`, `systems/adminPanel.js`, `systems/hud.js`, `systems/levelManager.js`, `HANDOVER.md`.
- **Comportements touchés** : aucun comportement de `Vehicle` modifié ; `arrive`, `avoid` et `pursuePerfect` restent inchangés.
- **Paramètres ajoutés dans config.js** : sprint ×1,5, force ×1,3, endurance 2,5 s, régénération 0,6/s, délai 1 s, bruit ×1,5 ; réaction 0,7 s à ×0,35 puis 0,4 s d'accélération ; capture ×0,8 ; `reactionMult` N1→N5 = 1/0,9/0,8/0,7/0,6.
- **Comment tester** : maintenir le clic gauche commencé sur le canvas, épuiser/recharger la barre, entrer en CHASE, se cacher derrière un meuble et vérifier avec `D` « surpris » et le cercle de capture ; cliquer un curseur avec `A`.
- **Ça marche** : endurance épuisée en 2,52 s, déverrouillée 1,62 s plus tard, clic admin ignoré, réactions 0,70→0,42 s, seuil de capture 23,2 px et aucune erreur console Chromium.
- **Ça ne marche pas / limites** : équilibrage humain complet et cachettes de chaque niveau à confirmer manuellement.
- **Décisions prises et pourquoi** : le plafond de poursuite reste calculé sur les 4 px/frame de marche, afin que le sprint à 6 px/frame crée seul l'écart temporaire.
- **Temps passé (estimé)** : 50 min — **Difficulté (1-5)** : 4
- **Pour le README** : le sprint consomme une endurance visible et exploite le bref temps de surprise du garde pour créer une vraie fenêtre de fuite.
- **Commit** : `feat: sprint + stamina + guard reaction time`

### #9 — 2026-11-28 — Codex / GPT-5 — Phase 4
- **Tâche** : accélérer la détection proche et empêcher la poursuite de perdre le voleur à cause de l'angle.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `config.js`, `entities/guard.js`, `systems/visionSystem.js`, `systems/adminPanel.js`, `HANDOVER.md`.
- **Comportements touchés** : `pursuePerfect` reste celui de Vehicle ; sa cible devient le voleur visible ou une copie fantôme de la dernière observation.
- **Paramètres ajoutés dans config.js** : `nearFillMult=3`, `farFillMult=0.8`, `instantRadiusRatio=0.30`, `chaseVisionMult=1.4`, `chaseTurnMult=3`.
- **Comment tester** : entrer dans un cône à 80 px, fuir à découvert, puis passer derrière un meuble avec `D` actif.
- **Ça marche** : N1 détecte à 80 px en 0,73 s ; poursuite ouverte verrouillée ; obstacle déclenche le fantôme puis SEARCH ; aucune erreur console.
- **Ça ne marche pas / limites** : parcours manuel complet sur les cinq niveaux non réalisé.
- **Décisions prises et pourquoi** : l'angle est ignoré uniquement en CHASE ; distance et occultation restent les deux moyens de rompre le verrouillage.
- **Temps passé (estimé)** : 45 min — **Difficulté (1-5)** : 4
- **Pour le README** : un garde mémorise désormais position et vitesse au dernier contact visuel, puis poursuit ce fantôme quand le voleur se cache.
- **Commit** : `fix: fast close detection + locked chase + ghost target`

### #8 — 2026-11-28 — Codex / GPT-5 — Phase 4
- **Tâche** : ajouter une campagne de cinq niveaux avec difficulté croissante et validation automatique.
- **Fichiers créés** : `systems/levelManager.js`.
- **Fichiers modifiés** : `config.js`, `entities/guard.js`, `entities/thief.js`, `entities/noisePing.js`, `systems/visionSystem.js`, `systems/gameState.js`, `systems/hud.js`, `systems/adminPanel.js`, `sketch.js`, `style.css`, `index.html`, `HANDOVER.md`.
- **Comportements touchés** : aucun comportement réécrit ; les mêmes profils reçoivent des vitesses, visions et temporisations effectives par niveau.
- **Paramètres ajoutés dans config.js** : `levels[5]` avec obstacles, chemins, gardes, pièces et neuf multiplicateurs de difficulté.
- **Comment tester** : ouvrir `?level=5`, utiliser les boutons Niveau dans `A`, gagner puis presser Entrée, perdre puis presser R, observer `D`.
- **Ça marche** : les cinq niveaux passent chemins/placements/200 px/flood fill à 800×600 et 1200×713 ; niveau 5 à 60,3 FPS ; progression, retry et cumul testés dans Chromium.
- **Ça ne marche pas / limites** : équilibrage humain complet des cinq niveaux non réalisé.
- **Décisions prises et pourquoi** : poursuite plafonnée à 95 % de la vitesse du voleur ; départ et seconde patrouille du N1 ajustés car l'ancien chemin traversait le départ et violait la nouvelle marge de 200 px.
- **Temps passé (estimé)** : 95 min — **Difficulté (1-5)** : 5
- **Pour le README** : cinq configurations réutilisent exactement les mêmes systèmes, tandis que leurs multiplicateurs rendent progressivement la surveillance plus sévère.
- **Commit** : `levels: 5-level progression with difficulty multipliers`

### #7 — 2026-11-28 — Codex / GPT-5 — Phase 4
- **Tâche** : rendre une partie complète gagnable ou perdable avec butin, sortie, alarme, pièces et HUD.
- **Fichiers créés** : `entities/loot.js`, `entities/exitZone.js`, `entities/coin.js`, `entities/noisePing.js`, `systems/gameState.js`, `systems/hud.js`.
- **Fichiers modifiés** : `config.js`, `index.html`, `sketch.js`, `systems/adminPanel.js`, `HANDOVER.md`.
- **Comportements touchés** : la pièce utilise uniquement `arrive` via son propre BehaviorManager ; gardes et voleur inchangés.
- **Paramètres ajoutés dans config.js** : quatre butins, sortie, départ, réglages `loot`, `exit`, `coin`, `alert`, `hud` et leurs plages Admin.
- **Comment tester** : ramasser les quatre losanges puis rejoindre la sortie ; se faire capturer ; maintenir une poursuite ; lancer trois pièces avec Espace ; presser `R`.
- **Ça marche** : victoire, deux défaites, gel, reset, limite de trois pièces, collision meuble, ping et distraction vérifiés dans Chromium à 1200×713 et 800×600 ; aucune erreur console.
- **Ça ne marche pas / limites** : trois niveaux, presets, son et équilibrage fin restent hors périmètre.
- **Décisions prises et pourquoi** : le ping possède une position immobile copiée afin qu'un leurre ne suive jamais le voleur ; l'alarme exige environ 8,3 s de poursuite continue.
- **Temps passé (estimé)** : 80 min — **Difficulté (1-5)** : 5
- **Pour le README** : Night Heist possède désormais une boucle complète, de l'infiltration au butin puis à l'extraction, avec des pièces qui détournent réellement la machine à états.
- **Commit** : `phase4: loot + exit + alert + coin + win/lose`

### #6 — 2026-11-28 — Codex / GPT-5 — Phase 3
- **Tâche** : corriger le garde bloqué en enquête près du voleur.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `config.js`, `entities/guard.js`, `systems/visionSystem.js`, `systems/adminPanel.js`, `HANDOVER.md`.
- **Comportements touchés** : aucun comportement de `Vehicle` modifié ; orientation stable, bruit actualisé et proximité ajoutés autour des profils existants.
- **Paramètres ajoutés dans config.js** : `guard.turnRate = 6`, `detection.closeRadius = 55`, `detection.closeFillRate = 2`.
- **Comment tester** : passer devant puis derrière un garde à moins de 55 px, recommencer avec Shift et derrière un meuble, puis observer le point de bruit avec `D`.
- **Ça marche** : derrière à 45 px, jauge 0,43 → 0,83 → 1 et passage en CHASE en 0,6 s ; Shift réduit le rayon à 27,5 px ; occultation et bruit mobile vérifiés dans Chromium.
- **Ça ne marche pas / limites** : équilibrage manuel à confirmer.
- **Décisions prises et pourquoi** : `facing` est découplé de la faible vitesse oscillante ; la proximité ignore l'angle mais jamais les obstacles.
- **Temps passé (estimé)** : 35 min — **Difficulté (1-5)** : 3
- **Pour le README** : une orientation persistante et une détection rapprochée empêchent les oscillations du steering de rendre un garde aveugle.
- **Commit** : `fix: stable vision facing + proximity detection`

### #5 — 2026-11-28 — Codex / GPT-5 — Phase 3
- **Tâche** : ajouter un BehaviorManager par véhicule, le bruit du voleur et les cinq états des gardes.
- **Fichiers créés** : `core/behaviorManager.js`, `systems/gameEvents.js`.
- **Fichiers modifiés** : `config.js` (boucle intérieure, profils et paramètres), `core/path.js` (point le plus proche), `entities/thief.js` et `entities/guard.js` (managers, bruit, états), `sketch.js` (événements, capture, reset), `systems/adminPanel.js`, `style.css`, `index.html`, `HANDOVER.md`.
- **Comportements touchés** : PATROL `follow:1.5 separate:1.2 avoid:3` ; INVESTIGATE `arrive:1 separate:1 avoid:3 wander:0.6` ; CHASE `pursuePerfect:1 separate:1.5 avoid:3` ; SEARCH `arrive:1 wander:1 avoid:3` ; RETURN `arrive:1 separate:1 avoid:3`.
- **Paramètres ajoutés dans config.js** : bruit, durées d'état, vitesse de poursuite, rayon d'alerte, profils et seconde boucle de patrouille.
- **Comment tester** : ouvrir le jeu ; `D` puis `1` à `5` ; faire courir le voleur près d'un garde, entrer puis sortir de son cône, toucher un garde et presser `R` ; utiliser `A` pour modifier les profils.
- **Ça marche** : 60.3 FPS sans debug et 60.0 avec ; les deux gardes ont parcouru 468/424 px en 3 s ; bruit, contact, perte de vue, retour au chemin, raccourcis et alerte inter-garde vérifiés dans Chromium ; aucune erreur console.
- **Ça ne marche pas / limites** : l'équilibrage et l'enchaînement complet en jeu réel restent à confirmer manuellement.
- **Décisions prises et pourquoi** : les profils activent uniquement les comportements utiles à l'état ; le bruit furtif est rapporté à la vitesse maximale normale pour que Shift réduise réellement son rayon.
- **Temps passé (estimé)** : 75 min — **Difficulté (1-5)** : 5
- **Pour le README** : un manager de comportements pondérés permet aux gardes de passer d'une patrouille prudente à une poursuite prédictive sans dupliquer les steering behaviors du cours.
- **Commit** : `phase3: behavior manager + guard states + noise`

### #4 — 2026-11-28 — Codex / GPT-5 — Phase 2
- **Tâche** : corriger les gardes qui s'immobilisaient dans le corridor.
- **Fichiers créés** : aucun.
- **Fichiers modifiés** : `config.js` (espacement des points), `entities/guard.js` (vitesse initiale explicite), `sketch.js` (densification du chemin et recréation après resize), `HANDOVER.md`.
- **Comportements touchés** : aucun comportement réécrit ; `follow` reste celui du cours.
- **Paramètres ajoutés dans config.js** : `guard.pathPointSpacing = 20`.
- **Comment tester** : recharger, observer un tour complet des deux gardes, redimensionner et vérifier qu'ils repartent.
- **Ça marche** : simulation 1 800 frames, distances 3 674/3 195 px, vitesse minimale 1.37 ; aucun arrêt.
- **Ça ne marche pas / limites** : tour complet à confirmer visuellement dans le navigateur.
- **Décisions prises et pourquoi** : conserver les 7 points de configuration mais densifier les segments pour que `follow()` trouve toujours un point local proche.
- **Temps passé (estimé)** : 25 min — **Difficulté (1-5)** : 3
- **Pour le README** : la densité des points d'un chemin influence directement la continuité d'un path following fondé sur projection.
- **Commit** : `fix: guards initial velocity on path`

### #3 — 2026-11-28 — Codex / GPT-5 — Phase 2
- **Tâche** : ajouter deux gardes en patrouille, la vision avec occultation par le mobilier et une jauge de détection sans interaction de capture.
- **Fichiers créés** : `core/path.js`, `entities/guard.js`, `systems/visionSystem.js`.
- **Fichiers modifiés** : `AGENTS.md` (règles 3 et 12), `config.js` (chemin, gardes, détection et Admin), `index.html` (scripts), `sketch.js` (patrouille, vision, redimensionnement), `systems/adminPanel.js` et `style.css` (groupes et correctif de largeur), `HANDOVER.md`.
- **Comportements touchés** : `follow` poids 1.5, `separate` poids 1.2, `avoid` poids 3 ; appels hérités explicites, sans modification du noyau.
- **Paramètres ajoutés dans config.js** : chemin fermé, réglages Guard, vision, remplissage/décroissance, furtivité et plages des curseurs Admin.
- **Comment tester** : recharger la page ; vérifier les deux patrouilles ; `D` pour le chemin, les cônes et forces ; placer le voleur dans/hors du cône et derrière un obstacle ; maintenir Shift ; `A` pour modifier Gardes/Détection ; redimensionner.
- **Ça marche** : tous les JS passent `node --check` ; les trois tests de vision passent ; la boucle respecte la marge des obstacles à 800×600 et 1200×800 ; les ressources répondent en HTTP 200.
- **Ça ne marche pas / limites** : l'animation, la console du navigateur et les collisions visibles n'ont pas pu être observées automatiquement.
- **Décisions prises et pourquoi** : boucle complexe fermée compatible avec le modulo de `follow()` ; `ahead2` violet est strictement lié à `Vehicle.debug`, désormais resynchronisé avec `CONFIG.debug.enabled` à chaque frame.
- **Temps passé (estimé)** : 80 min — **Difficulté (1-5)** : 4
- **Pour le README** : les gardes patrouillent par steering blending et leur vision combine distance, angle et occultation réelle par les obstacles.
- **Commit** : `phase2: guards patrol + vision cone + detection`

### #2 — 2026-11-28 — Codex / GPT-5 — Phase 1
- **Tâche** : créer le voleur inertiel, huit obstacles circulaires, le debug des forces et les réglages Admin de la phase 1.
- **Fichiers créés** : `entities/obstacle.js`, `entities/thief.js`, `systems/adminPanel.js`, `style.css`.
- **Fichiers modifiés** : `AGENTS.md` (remplacé par le texte imposé), `config.js` (paramètres de phase 1), `index.html` (ordre des scripts et feuille de style), `sketch.js` (boucle jouable, touches D/A, redimensionnement), `HANDOVER.md` (état, roadmap et présente entrée).
- **Comportements touchés** : `arrive` poids 1, `avoid` poids 4, `boundaries` poids 3 ; les méthodes héritées ne sont pas modifiées.
- **Paramètres ajoutés dans config.js** : apparence et debug du voleur, poids, marge des limites, huit obstacles relatifs, convention de rayon, plages des six curseurs Admin.
- **Comment tester** : ouvrir avec Live Server ; déplacer la souris ; maintenir Shift ; activer `D` et vérifier les forces/ahead/rayons/FPS ; activer `A`, manipuler chaque curseur et replier le panneau ; redimensionner la fenêtre ; contrôler la console.
- **Ça marche** : tous les JavaScript hors `reference/` passent `node --check` ; la page, le CSS et les sept scripts répondent en HTTP 200 ; `core/vehicle.js` reste identique à la référence.
- **Ça ne marche pas / limites** : aucun navigateur automatisable n'est disponible dans l'environnement, donc le rendu, la console et l'absence de chevauchement doivent être confirmés manuellement.
- **Décisions prises et pourquoi** : `Obstacle.r` vaut deux fois son rayon visuel pour compenser le facteur `0.5` de `avoid()` ; `Thief` surcharge l'orchestration fragile du parent et limite la somme pondérée une seule fois.
- **Temps passé (estimé)** : 65 min — **Difficulté (1-5)** : 4
- **Pour le README** : le mode debug montre séparément `arrive`, `avoid` et `boundaries`, tandis que les curseurs permettent d'observer immédiatement l'effet de leurs paramètres.
- **Commit** : `phase1: thief arrive + avoid + debug + admin`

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
- Convention des obstacles : `r = 2 × R` et `r_pourDessin = R` ; toute géométrie autre que `avoid()` utilise `r_pourDessin`.
- La somme des forces pondérées est limitée à `maxForce` une seule fois ; les poids expriment donc des priorités relatives.
- Un `BehaviorManager` par véhicule ; les états des gardes changent le profil de comportements.
- `CONFIG` unique dans `config.js` ; progression sur cinq niveaux, presets Facile / Normal / Cauchemar annulés.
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

### 2026-11-28 — Poursuite perdue à la limite du cône — Phase 4
- **Ce qu'on voulait** : une poursuite persistante tant que le voleur reste visible.
- **Ce qui s'est passé** : le garde quittait CHASE après être sorti du rayon normal et continuait à viser le voleur réel derrière les obstacles.
- **Cause réelle** : à 3,51 contre 4 px/frame, la distance dépassait 260 px vers 6 s ; `lostTime` atteignait 2,07 s, tandis que la cible restait l'objet Thief réel.
- **Correction** : rayon de poursuite ×1,4, angle ignoré en CHASE et cible fantôme copiée lors de la dernière visibilité.
- **Trace** : mesures Chromium toutes les 200 ms ; capture à ajouter dans `docs/traces/` si souhaité.
- **Leçon** : perdre la ligne de vue doit changer l'information disponible au steering, pas seulement l'état.

### 2026-11-28 — Enquête oscillante et garde aveugle à courte distance — Phase 3
- **Ce qu'on voulait** : un garde en INVESTIGATE capable de repérer un voleur proche.
- **Ce qui s'est passé** : le cône tournait avec la vitesse de `wander` et la jauge restait entre 0 et 0,04 à 70 px.
- **Cause réelle** : à seulement 0,12–0,15 px/frame, la direction oscillait de 9° à 178° ; le remplissage intermittent était effacé par la décroissance.
- **Correction** : vecteur `facing` à rotation limitée, proximité avec ligne de vue et actualisation continue du point de bruit audible.
- **Trace** : mesures automatisées Chromium ; capture à ajouter dans `docs/traces/` si souhaité.
- **Leçon** : la direction de regard ne doit pas dépendre directement d'une vitesse presque nulle et instable.

### 2026-11-28 — Gardes immobiles dans le corridor — Phase 2
- **Ce qu'on voulait** : deux gardes parcourant en continu la boucle fermée.
- **Ce qui s'est passé** : vitesse initiale 2.60 puis 0.04, avec les trois forces revenues à zéro.
- **Cause réelle** : les 7 segments étaient trop longs pour la projection de `follow()` ; après correction, le garde rentrait dans le corridor sans force motrice restante.
- **Correction** : échantillonner les 7 segments tous les 20 px et recréer les gardes après redimensionnement.
- **Trace** : à ajouter dans `docs/traces/` si une capture de la version immobile est disponible.
- **Leçon** : une boucle géométriquement fermée peut nécessiter des points intermédiaires pour rester compatible avec l'implémentation de suivi utilisée.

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
