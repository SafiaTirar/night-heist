# ROADMAP — Night Heist

Checklist opérationnelle. La spécification complète est dans `GAME_SPEC.md`, l'état courant dans `HANDOVER.md`.
Coche les cases ici **et** dans la section 3 de `HANDOVER.md` à la fin de chaque phase.

**Efforts** (relatifs, à adapter à ton emploi du temps) : S = 1 à 2 h · M = une demi-journée · L = une journée.

## Vue d'ensemble

| Phase | Titre | Effort | Priorité | Ce qu'on voit à l'écran |
|---|---|---|---|---|
| 0 | Fondations | S | Indispensable | Page vide en ligne, FPS en debug |
| 1 | Noyau jouable | M | Indispensable | Voleur avec inertie qui évite le mobilier |
| 2 | Garde en patrouille | M | Indispensable | Gardes en ronde avec cône de vision |
| 3 | États + BehaviorManager | L | Indispensable | Les gardes enquêtent, poursuivent, fouillent, reviennent |
| 4 | Boucle de jeu complète | L | Indispensable | Partie jouable, victoire et défaite |
| 5 | Chiens, caméras, encerclement | L | « Wow » 1 | Gardes qui entourent le voleur |
| 6 | Évolution par ADN | L | « Wow » 2 | Gardes différents d'une nuit à l'autre |
| 7 | Finition | M | Minimum obligatoire, le reste en bonus | Son, lumière, menu, presets |
| 8 | Livrables | M | Indispensable | Vidéo, README, traces |

**Version sûre = 0, 1, 2, 3, 4, un minimum de 7, puis 8.** Les phases 5 et 6 se font seulement quand la version sûre est jouable et en ligne.

## Règle de passage d'une phase à la suivante

Tu passes à la phase suivante seulement si : tous les critères de la phase sont cochés, aucune erreur console, `HANDOVER.md` à jour, commit fait, **et le rapport a été relu** (par moi ou par toi si tu es pressée). Prends au moins un screenshot daté par phase dans `docs/traces/`, même quand tout marche : le prof veut des traces des versions intermédiaires.

---

## Phase 0 — Fondations
**Objectif** : un squelette propre, en ligne dès le premier jour.

- [ ] Créer le repo `night-heist` (séparé de ton fork du cours)
- [ ] Mettre `GAME_SPEC.md`, `HANDOVER.md`, `README_SKELETON.md`, `ROADMAP.md` à la racine
- [ ] Créer `reference/` (copie en lecture seule du repo du prof) et l'ajouter au `.gitignore`
- [ ] Structure de dossiers de `GAME_SPEC.md` section 8
- [ ] `core/vehicle.js` copié, p5 dans `libraries/`
- [ ] Audit de `core/vehicle.js` (méthodes, dépendances globales) dans le rapport
- [ ] `config.js` + `sketch.js` minimal + touche D pour le FPS
- [ ] Section « Projet jeu » dans `AGENTS.md`, `README_SKELETON.md` renommé en `README.md`
- [ ] **GitHub Pages activé, la page s'ouvre en ligne**

**Critères** : Live Server sans erreur console, canvas visible, D bascule le FPS, lien en ligne qui marche.
**Commit** : `phase0: scaffolding`
**Trace à capturer** : screenshot de la page en ligne.
**Journal perso** : combien de temps pour le déploiement ? Une difficulté de chemins relatifs ?

## Phase 1 — Noyau jouable
**Objectif** : piloter un voleur qui a du poids.

- [ ] `Obstacle extends Vehicle` (cercle immobile), ~8 obstacles depuis un tableau de données
- [ ] `Thief extends Vehicle` : `arrive` vers la souris, Shift = marche lente, `avoid`, `boundaries`
- [ ] Mode Debug : vitesse, une flèche par force (code couleur), `ahead`/`ahead2`, rayon de ralentissement
- [ ] Mode Admin (touche A) : curseurs `maxSpeed`, `maxForce`, `slowingRadius`, `sneakMultiplier`, poids `avoid`, poids `boundaries`
- [ ] Panneau masqué en mode Joueur

**Critères** : inertie visible, ralentit à l'arrivée, contourne les obstacles sans les traverser, Shift ralentit, D montre les forces, A change le comportement en direct.
**Commit** : `phase1: thief arrive + avoid + debug + admin`
**Trace à capturer** : screenshot avec D activé (flèches de forces visibles).
**Journal perso** : quel poids `avoid` / `arrive` donne un résultat naturel, et pourquoi ?

## Phase 2 — Garde en patrouille
**Objectif** : des gardes crédibles qui voient.

- [ ] `core/path.js` repris de l'exemple 5
- [ ] `Guard extends Vehicle` : `follow(path)` + `separate` + `avoid`
- [ ] 2 gardes sur le même chemin fermé qui contourne le mobilier
- [ ] Cône de vision (rayon + angle) en `config.js` et dans le debug
- [ ] `DetectionSystem` : jauge de détection 0 → 1 au-dessus du garde (« ? » vers 0.4, « ! » à 1)
- [ ] Curseurs admin : rayon et angle de vision, poids `follow` / `separate` / `avoid`
- [x] J1 : chemins dégagés des vitrines, cibles reprojetées et anti-blocage générique testé 180 s par niveau
- [x] J2 : waypoints persistants par garde, reprise de sa route après poursuite, blocage réel détecté et chemins sous la marge HUD

**Critères** : gardes qui ne se collent pas, aucun obstacle traversé, jauge qui monte dans le cône et redescend dehors, rien ne détecte derrière un garde.
**Commit** : `phase2: guard follow + detection cone`
**Trace à capturer** : cône de vision et chemin en debug ; **une version ratée** (par exemple avec `separate` à 0).
**Journal perso** : comment la projection scalaire de l'exemple 5 intervient dans `follow` ?

## Phase 3 — États et BehaviorManager
**Objectif** : l'aspect « dynamique » que le prof demande.

- [ ] `core/behaviorManager.js` : `add`, `remove`, `activate`, `deactivate`, `changeWeight`, `getBehavior`, `getSteeringForce`, `setProfile`
- [ ] Remplacer le `applyBehaviors` du voleur et du garde par le `BehaviorManager`
- [ ] États `PATROL`, `INVESTIGATE`, `CHASE`, `SEARCH`, `RETURN` (tableau de `GAME_SPEC.md` section 4)
- [ ] `NoiseSystem` : rayon de bruit ∝ vitesse du voleur
- [ ] État du garde affiché en texte en debug ; poids par état réglables en admin
- [ ] Sauvegarde / chargement des profils en `localStorage`

**Critères** : chaque transition se provoque à la main ; l'état s'affiche ; les poids d'un état se règlent en direct ; `RETURN` ramène bien le garde sur son chemin.
**Commit** : `phase3: state machine + behavior manager + noise`
**Trace à capturer** : un screenshot par état (5 images) ; une version ratée (par exemple un garde bloqué en `RETURN`).
**Journal perso** : quel est le point le plus délicat entre deux états, et comment l'as-tu réglé ?

## Phase 4 — Boucle de jeu complète

- [x] Une vitrine par butin, aura violette et bascule vers `display_empty`
- [x] Atteignabilité des vingt butins validée par flood fill à portée réelle
**Objectif** : une vraie partie, du début à la fin.

- [ ] `Loot`, `ExitZone`, jauge d'alerte globale
- [ ] `Coin` (lancée à la souris, `arrive`) + `NoisePing` qui attire les gardes
- [ ] Victoire (butin + sortie) et défaite (alerte pleine ou contact)
- [ ] `HUD`, `GameState`, `LevelManager` avec 3 niveaux (données, pas du code en dur)
- [ ] Presets Facile / Normal / Cauchemar dans `config.js`

**Critères** : une partie se joue du début à la fin, victoire et défaite marchent, la pièce détourne bien un garde, les 3 niveaux se chargent.
**Commit** : `phase4: full game loop`
**Trace à capturer** : un GIF ou une courte vidéo d'une partie.
**Journal perso** : qu'est-ce qui rend le jeu amusant ou frustrant ? Qu'as-tu changé pour ça ?

## Phase 4.5 — Progression et équilibrage

- [x] Cinq niveaux de données avec difficulté croissante
- [x] Détection proche, poursuite verrouillée et cible fantôme
- [x] Sprint, endurance, réaction du garde et contact ajusté
- [x] Chronomètres par niveau, progression des vitesses et touche de sprint X
- [x] J2 : limites de temps raccourcies d'environ 18 %, alerte à 35 s et compte à rebours critique animé dès 15 s
- [x] J2 : dimensions du HUD restaurées aux valeurs pré-b1c8571, avec marge haute et commandes audio préservées

**État** : version sûre jouable avec caméras ; aucun chien, encerclement ou évolution ajouté.

## Phase 5 — Chiens, caméras, coordination (« wow » 1)

> **Piste d'amélioration non faite** : l'encerclement `offsetPursue` et les chiens restent hors de la version sûre actuelle.

- [ ] `Dog extends Vehicle` : `wander`, suit la trace du voleur (points de `thief.path`), `pursue`, `separate`, `avoid`
- [x] `SecurityCamera extends Vehicle` (`maxSpeed = 0`), balayage, cône, alerte
- [x] Alerte caméra vers le garde le plus proche et les gardes dans `alertRadius`
- [x] Feedback caméra : cône rouge, LED/jauge, lien, marqueur, HUD et sons événementiels
- [ ] **`offsetPursue`** dans `Guard` : encerclement autour de la position prédite du voleur, décalage `360° / n`
- [ ] Debug : trace de flair, points d'encerclement

**Critères** : plusieurs gardes en poursuite se répartissent autour du voleur ; un chien suit ta trace ; une caméra déclenche une alerte.
**Commit** : `phase5: dogs + cameras + offsetPursue`
**Trace à capturer** : encerclement en debug avec les points visibles.
**Journal perso** : comment as-tu conçu `offsetPursue` ? Peux-tu l'expliquer sans regarder le code ?

## Phase 6 — Évolution par ADN (« wow » 2)

> **Piste d'amélioration non faite** : l'évolution des gardes n'est pas implémentée dans la version actuelle.

- [ ] `EvolutionManager` : gènes `visionRadius`, `visionAngle`, `hearingRadius`, `chaseSpeedMult` avec budget de points
- [ ] Fitness : temps de vue du voleur + bonus de capture − pénalité de leurre
- [ ] Sélection, clonage + mutation entre les nuits (schéma de l'exemple 8)
- [ ] Écran de fin de nuit (« Les gardes ont appris : vue +12 %… »)
- [ ] Admin : taux de mutation + graphique des gènes moyens

**Critères** : après 5 nuits, les gènes moyens ont changé et le jeu reste jouable (pas de gardes invincibles).
**Commit** : `phase6: guard evolution`
**Trace à capturer** : le graphique des gènes sur plusieurs générations.
**Journal perso** : quel équilibrage a été nécessaire ? Qu'est-ce qui a mal tourné d'abord ?

## Phase 7 — Finition

- [x] Rendu par sprites documentés : sol, murs, mobilier, sortie, voleur et gardes directionnels avec fallback procédural
- [x] Faisceaux ambrés issus de la lampe visuelle, sans modifier la vision logique

Minimum obligatoire :
- [x] Son procédural Web Audio, menu de démarrage et aide des commandes
- [x] J2 : crescendo et pulsation au menu après clic, tension liée à l'alerte, stingers et volume/muet sans assets audio externes
- [x] Mode Joueur propre : panneau admin masqué par défaut
- [x] J2 : panneau/curseurs, raccourcis admin et debug accessibles uniquement avec `?admin=1`
- [x] Éclairage sombre, animations procédurales et particules (finition D2b)
- [x] Interface I1 : HUD écran, menu illustré, pause et écrans de fin avec records
- [x] Retouche I2 : HUD agrandi, échelle automatique et mises en page responsives

Bonus si le temps le permet :
- [ ] Lumière radiale / obscurité autour du voleur
- [ ] Particules, tremblement d'écran à l'alerte
- [ ] Présentation soignée (palette, typo, titre)

**Critères** : un inconnu comprend le jeu sans explication en moins de 30 secondes.
**Commit** : `phase7: polish`
**Trace à capturer** : avant / après de la présentation.

## Phase 8 — Livrables

- [ ] Vidéo YouTube de 1 à 2 min (script : 10 s accroche, 40 s gameplay, 30 s debug + admin + évolution, 10 s « ce que j'ai appris »)
- [ ] README complété selon `README_SKELETON.md` : section « À regarder en priorité » en tête, tableau des comportements, difficultés, temps passé, fierté, traces
- [ ] Liens du jeu et de la vidéo en haut du README
- [ ] IDE et modèles d'IA indiqués
- [ ] Checklist finale de `GAME_SPEC.md` section 11 passée
- [ ] Repo envoyé selon les consignes du prof (nom et prénom indiqués ; si le repo est privé, l'inviter)

**Commit** : `release: v1.0`
**Test final** : quelqu'un d'extérieur ouvre le README, trouve les 5 points à regarder en moins d'une minute.

---

## Boucle de travail à répéter à chaque tâche

1. Prompt d'ouverture à l'agent (il résume l'état, attend ton « go »).
2. Tu lui donnes **une** tâche, avec critères testables.
3. Tu testes dans le navigateur (D et A activés).
4. L'agent met à jour `HANDOVER.md` et te donne le « Rapport pour Claude » et l'« Explication pour moi ».
5. Tu lis l'explication : si tu ne peux pas la redire avec tes mots, demande-lui de te l'expliquer autrement avant de continuer.
6. Tu me colles le rapport pour relecture (poids, doublons avec `Vehicle`, équilibre, ce que tu devras défendre à l'oral).
7. Commit, screenshot dans `docs/traces/`, une ligne dans ton journal personnel.

## Risques à surveiller

| Risque | Parade |
|---|---|
| `core/vehicle.js` mal adapté à plusieurs classes | Audit de la phase 0, relu avant d'aller plus loin |
| L'agent réécrit un comportement du cours | Règle 4 dans `AGENTS.md`, vérifié dans chaque rapport |
| Gardes injouables après l'évolution | Budget de points sur les gènes, bornes min/max, presets de difficulté |
| Temps qui manque | Version sûre d'abord, phases 5 et 6 seulement ensuite |
| Code que tu ne sais pas expliquer | « Explication pour moi » à chaque tâche, prompt « je veux comprendre » |
| Hébergement oublié | Déployé dès la phase 0 |
