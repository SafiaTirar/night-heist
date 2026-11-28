# NIGHT HEIST (titre provisoire) — Spécification et roadmap

Jeu d'infiltration 2D en p5.js. Tu es un voleur, des gardes, des chiens et des caméras te cherchent.
**Tout ce qui bouge est un `Vehicle` piloté par des steering behaviors.** Le jeu sert à *montrer* que tu comprends Reynolds.

---

## 0. Règles à copier dans `AGENTS.md` (section « Projet jeu »)

1. Lire dans cet ordre au début de chaque session : `AGENTS.md`, `GAME_SPEC.md`, `HANDOVER.md`, `core/vehicle.js`.
2. **Ne jamais réécrire** un comportement qui existe déjà dans `core/vehicle.js` (`seek`, `flee`, `arrive`, `pursue`, `pursuePerfect`, `evade`, `wander`, `follow`, `avoid`, `separate`, `boundaries`, `align`, `cohesion`). Les appeler. Si un comportement est insuffisant, l'étendre dans la sous-classe et expliquer pourquoi dans `HANDOVER.md`.
3. Une classe par fichier, nom de fichier en camelCase. Tout élément animé ou susceptible de bouger (joueur, garde, chien, caméra, pièce, butin, obstacle) est un `extends Vehicle`.
4. Le mouvement passe uniquement par `applyForce()` + `update()`. Jamais de `pos.x += ...` à la main (sauf téléportation / init).
5. Chaque comportement retourne un `p5.Vector` limité à `maxForce` ; les poids sont appliqués dans le `BehaviorManager`, pas en dur dans le code.
6. Tous les paramètres réglables vivent dans `config.js` (un seul objet `CONFIG`). Pas de nombre magique dans les classes.
7. Chaque classe a un `debugDraw()` appelé seulement si `CONFIG.debug.enabled`.
8. Commentaires utiles (en français) sur **pourquoi** une force est appliquée, pas sur ce que fait `+=`.
9. Pas de bibliothèque supplémentaire sans me demander. Pas de bundler.
10. **Fin de chaque tâche : mettre à jour `HANDOVER.md` (voir son protocole) et produire le « Rapport pour Claude ».**

---

## 1. Pitch

Une nuit, un musée / manoir. Tu dois voler N objets et atteindre la sortie avant que la jauge d'alerte soit pleine.
Les gardes patrouillent, entendent tes pas, soupçonnent, te pourchassent, te cherchent, puis reprennent leur ronde.
**Chaque nuit, les gardes évoluent** (ADN comme l'exemple 8) : leur vue, leur ouïe et leur vitesse s'adaptent à ta façon de jouer.

Sensation visée : tension (vue, bruit, cône de vision), tendresse du mouvement (inertie du voleur via `arrive`), moments de malice (pièce de distraction qui détourne un garde).
Références : *Metal Gear* (cône de vision), *Mark of the Ninja* (bruit visible), *Hitman GO* (lisibilité).

## 2. Boucle de jeu

1. Niveau chargé : pièces, obstacles ronds (mobilier), chemins de patrouille, butin, sortie.
2. Le voleur suit la souris avec `arrive`. `Shift` = marche lente et silencieuse. `Espace` = lancer une pièce vers la souris.
3. Bruit du voleur proportionnel à sa vitesse (rayon visible en debug, en onde discrète en jeu).
4. Gardes : machine à états (section 4). Chiens : flair. Caméras : balayage + alarme.
5. Victoire : butin récupéré + sortie atteinte. Défaite : jauge d'alerte pleine ou voleur attrapé.
6. Entre deux nuits : phase d'évolution des gardes, score, nouvelle nuit.

**Choix de design imposé par le code du cours :** `avoid()` fonctionne avec des **obstacles circulaires**. Le mobilier est donc rond (statues, tables rondes, piliers, plantes), ou un meuble long = une rangée de cercles. Les murs du niveau = `boundaries()`.

## 3. Entités et comportements

| Classe | Hérite de | Comportements utilisés | Remarque |
|---|---|---|---|
| `Thief` | `Vehicle` | `arrive(mouse)`, `avoid` (mobilier), `boundaries` | `maxSpeed` change avec Shift ; émet du bruit |
| `Guard` | `Vehicle` | `follow(path)`, `separate`, `avoid`, `arrive` (enquête), `wander` (fouille), `pursuePerfect` (poursuite), `seek`/`arrive` (retour), **`offsetPursue` (nouveau)** | Machine à états + ADN |
| `Dog` | `Vehicle` | `wander`, suivi de la piste du voleur (`seek` de points de `thief.path`), `pursue`, `separate`, `avoid` | Plus rapide, vue faible, flair fort |
| `SecurityCamera` | `Vehicle` | `maxSpeed = 0`, balayage par angle, cône de vision | Hérite de `Vehicle` (règle « même fixe = Vehicle ») |
| `Coin` | `Vehicle` | lancée avec une vitesse initiale puis `arrive` vers le point visé | Crée un `NoisePing` à l'arrivée |
| `NoisePing` | `Vehicle` | aucun mouvement, durée de vie, rayon croissant | Les gardes dans le rayon sont alertés |
| `Loot` | `Vehicle` | immobile (`maxSpeed = 0`) | Peut devenir mobile plus tard (ex : butin gardé par un chien) |
| `Obstacle` | `Vehicle` | immobile | Cercle |
| `ExitZone` | `Vehicle` | immobile | Zone d'arrivée |

**Comportement original à ajouter (bonus fort) :** `offsetPursue` pour l'encerclement. Quand 2 gardes ou plus sont en poursuite, chacun vise la position prédite du voleur décalée d'un angle différent (`360° / n`) → ils se répartissent autour de lui au lieu de se coller en file. Il n'existe pas dans `common/vehicle.js` : c'est du code à toi, à expliquer au prof.

## 4. Machine à états des gardes

Jauge de détection par garde (0 → 1), visible au-dessus de sa tête : « ? » vers 0.4, « ! » à 1.

| État | Comportements actifs (poids indicatifs à régler en admin) | Entrée | Sortie |
|---|---|---|---|
| `PATROL` | `follow` 1.0, `separate` 1.0, `avoid` 2.0 | départ ou retour terminé | détection > 0.4 ou bruit entendu → `INVESTIGATE` ; détection = 1 → `CHASE` |
| `INVESTIGATE` | `arrive(pointDuBruit)` 1.0, `avoid` 2.0, `separate` 1.0 puis `wander` 0.6 en arrivant | bruit ou soupçon | rien trouvé après `investigateTime` → `RETURN` ; voleur vu → `CHASE` |
| `CHASE` | `pursuePerfect` 1.0 (ou `offsetPursue` si coéquipiers), `avoid` 3.0, `separate` 1.5, `maxSpeed × chaseSpeedMult` | détection = 1 | voleur perdu de vue `lostTime` → `SEARCH` ; contact → défaite |
| `SEARCH` | `arrive(derniereCiblePosition)` puis `wander` 1.0, `avoid` 2.0 | voleur perdu | `searchTime` écoulé → `RETURN` ; voleur vu → `CHASE` |
| `RETURN` | `arrive` vers le point le plus proche du chemin (projection scalaire, exemple 5-1), `avoid` | fin d'enquête / fouille | proche du chemin → `PATROL` |

Alerte générale : un garde en `CHASE` prévient les gardes dans un rayon `alarmRadius` → ils passent en `INVESTIGATE` vers la dernière position vue.

**Le `BehaviorManager` est ici le cœur de l'aspect « dynamique » demandé par le prof :** changer d'état = activer/désactiver des comportements et changer leurs poids, rien de plus.

## 5. `BehaviorManager` (instance par véhicule)

- Propriété : liste de `{ name, fn, weight, active }`.
- Méthodes : `add(name, fn, weight)`, `remove(name)`, `activate(name)`, `deactivate(name)`, `changeWeight(name, w)`, `getBehavior(name)`, `getSteeringForce()` (somme pondérée, limitée à `maxForce`), `setProfile(profileName)` pour charger un jeu de comportements d'un état.
- Chaque véhicule possède **sa propre instance** (la consigne du prof dit « associé à chaque véhicule »). Si tu hésites sur la « propriété statique » de sa slide, demande-lui.
- Sauvegarde/chargement des profils : en JSON via `localStorage` (bonus que le prof mentionne).

## 6. Évolution des gardes (ADN, comme l'exemple 8)

Gènes : `visionRadius`, `visionAngle`, `hearingRadius`, `chaseSpeedMult`.
**Budget de points** : la somme des gènes normalisés est plafonnée → un garde ne peut pas tout maximiser (vue ↔ vitesse ↔ ouïe). C'est ce qui rend l'évolution intéressante et évite des gardes invincibles.
Fitness d'un garde sur une nuit : temps passé à voir le voleur + bonus de capture − pénalité d'avoir été leurré par une pièce.
Reproduction entre nuits : on garde les meilleurs, on **clone + mutation** (même schéma que `Vehicle(x, y, dna)` de l'exemple 8). Curseur admin : taux de mutation.
Joueur : un message « Les gardes ont appris : vue +12 %, ouïe −5 % ». Admin : petit graphique des gènes moyens par génération.
(Pas de TensorFlow : léger, visible, explicable.)

## 7. Modes

- **Joueur** (par défaut) : menu (difficulté Facile / Normal / Cauchemar), HUD propre, pause, son. Aucun curseur.
- **Admin** (touche `A` ou `?admin=1`) : panneau repliable avec tous les curseurs, regroupés : Voleur, Gardes, Chiens, Détection, Bruit, Poids par comportement et par état, Évolution, Debug. Boutons : Sauver / Charger preset (localStorage), Reset.
- **Debug** (touche `D`, indépendant d'Admin) : voir ci-dessous.

Code couleur du debug (identique partout) :
`seek/arrive` vert · `follow` bleu · `avoid` rouge · `separate` orange · `pursue` magenta · `wander` gris.
À afficher : cônes de vision, rayon d'ouïe, vecteur vitesse, vecteurs de chaque force (longueur ∝ poids × force), vecteurs `ahead`/`ahead2` d'`avoid`, chemin de patrouille et point projeté, **état du garde en texte**, jauge de détection, gènes (ADN), FPS.

## 8. Architecture des fichiers

```
night-heist/
  index.html          (ordre des <script> : p5, core, entités, systèmes, sketch)
  sketch.js           (setup / draw / clavier, rien d'autre)
  config.js           (objet CONFIG unique + presets)
  core/
    vehicle.js        (copie de common/vehicle.js, NE PAS réécrire)
    behaviorManager.js
    path.js           (repris de l'exemple 5)
  entities/
    thief.js guard.js dog.js securityCamera.js coin.js noisePing.js loot.js obstacle.js exitZone.js
  systems/
    levelManager.js evolutionManager.js noiseSystem.js detectionSystem.js hud.js adminPanel.js debugRenderer.js gameState.js
  assets/             (sons, images)
  docs/
    traces/           (screenshots/vidéos des versions ratées ou intermédiaires, datées)
    journal.md        (alimente le README)
  AGENTS.md  GAME_SPEC.md  HANDOVER.md  README.md
```

Réutiliser `soundEngine.js` de `1-Seek` pour le son, et l'idée de dégradé radial de `1-Seek/1-Specification.md` pour la lumière / l'obscurité autour du voleur.

---

## 9. Roadmap par phases

Légende : **DoD** = Definition of Done (on ne passe à la phase suivante que si tout est coché).
« Version sûre » = phases 0 à 4, 7 (minimum), 8. Les phases 5 et 6 sont ce qui fait le « wow ».

### Phase 0 — Préparation (1 à 2 h)
- Fork du repo du cours + création du dossier `night-heist/`.
- Copier `common/vehicle.js` dans `core/vehicle.js`. Copier `AGENTS.md`, ajouter la section « Projet jeu » (section 0).
- Ajouter `GAME_SPEC.md`, `HANDOVER.md`, `README.md` (squelette), `docs/traces/`.
- **Déployer sur GitHub Pages dès le premier jour** (une page vide). L'hébergement est obligatoire, ne le laisse pas pour la fin.
- DoD : page en ligne, premier commit, les agents savent résumer le projet.

### Phase 1 — Noyau jouable
- `Thief` : `arrive` vers la souris, Shift (lent), obstacles ronds + `avoid`, `boundaries`.
- `config.js`, mode Debug (D) avec vecteurs, panneau Admin vide mais fonctionnel (1 ou 2 curseurs : `maxSpeed`, `maxForce`).
- DoD : tu pilotes le voleur, il a de l'inertie, il évite les obstacles, D affiche ses vecteurs.

### Phase 2 — Garde en patrouille
- `Guard` avec `follow(path)` + `separate` + `avoid`. 2 gardes sur un même chemin pour voir la séparation.
- Cône de vision (rayon + angle), détection du voleur avec jauge, dessin debug.
- DoD : les gardes patrouillent sans se coller ni traverser le mobilier, le cône est correct, la jauge monte et descend.

### Phase 3 — Machine à états + BehaviorManager
- `BehaviorManager`, états `PATROL / INVESTIGATE / CHASE / SEARCH / RETURN`, transitions du tableau section 4.
- Système de bruit (rayon ∝ vitesse du voleur).
- DoD : tu peux provoquer chaque transition à la main, l'état s'affiche en debug, les poids se règlent en admin.

### Phase 4 — Boucle de jeu complète
- Butin, sortie, jauge d'alerte, victoire/défaite, pièce de distraction (`Coin` + `NoisePing`), HUD, 3 niveaux.
- DoD : une partie complète se joue du début à la fin, victoire et défaite fonctionnent.

### Phase 5 — Chiens, caméras, coordination (« wow » 1)
- `Dog` (flair sur la piste du voleur), `SecurityCamera`, alerte générale, `offsetPursue` (encerclement).
- DoD : deux gardes en poursuite se répartissent autour du voleur ; un chien suit ta trace ; une caméra déclenche une alerte.

### Phase 6 — Évolution (« wow » 2)
- `EvolutionManager`, ADN avec budget, fitness, clone + mutation, écran de fin de nuit.
- Admin : taux de mutation + graphique des gènes.
- DoD : après 5 nuits, les gènes moyens ont visiblement changé et le jeu reste jouable (pas de gardes invincibles).

### Phase 7 — Finition (juice)
- Son (`soundEngine.js`), lumière radiale / obscurité, particules, tremblement d'écran à l'alerte, menu, tutoriel de 10 secondes, presets Facile/Normal/Cauchemar.
- Mode Joueur propre (panneau admin masqué par défaut).
- DoD : un inconnu comprend le jeu sans explication en moins de 30 secondes.

### Phase 8 — Livrables
- Vidéo YouTube 1 à 2 min (script : 10 s accroche, 40 s gameplay, 30 s debug + admin + évolution, 10 s « ce que j'ai appris »).
- README final (voir `README_SKELETON.md`), traces dans `docs/traces/`, liens du jeu et de la vidéo en haut du README.
- Envoi du repo au prof selon ses consignes.
- DoD : quelqu'un d'extérieur ouvre le README et sait en 1 minute quoi regarder.

### Bonus conditionnel
Si le mini-projet impose **ml5.js** (slide 55 des cours Nice 2025-2026) : contrôle du jeu par pose de la main ou de la tête, dans un mode séparé. À demander au prof avant d'investir du temps.

---

## 10. Prompts types

### Prompt d'ouverture (à coller au début de **chaque** session avec un agent)
```
Lis dans cet ordre : AGENTS.md, GAME_SPEC.md, HANDOVER.md, core/vehicle.js.
Avant de coder, réponds en 10 lignes maximum :
1) ce qu'est le jeu, 2) à quelle phase on est et ce qui est fait d'après HANDOVER.md,
3) la tâche que je vais te demander et ton plan en étapes.
N'écris aucun code avant mon « go ».
```

### Modèle de prompt de tâche
```
CONTEXTE : Phase <N> de GAME_SPEC.md.
OBJECTIF (une seule tâche) : <ce que je veux voir à l'écran, en 2-3 phrases>.
FICHIERS À LIRE : <liste>.
FICHIERS À CRÉER/MODIFIER : <liste>.
CONTRAINTES : respecter la section 0 de GAME_SPEC.md ; réutiliser les comportements de core/vehicle.js ;
paramètres dans config.js ; debugDraw() pour tout ce qui est nouveau.
CRITÈRES D'ACCEPTATION : <3 à 5 points testables à la souris/clavier>.
NE PAS FAIRE : <ex : ne pas toucher à core/vehicle.js, ne pas ajouter de bibliothèque>.
EN FIN DE TÂCHE : mets à jour HANDOVER.md (protocole du fichier), commite, et produis le
« Rapport pour Claude » + « Explication pour moi » (5 lignes : quelle force est appliquée et pourquoi).
```

### Exemple concret — Phase 2 (garde en patrouille)
```
CONTEXTE : Phase 2 de GAME_SPEC.md. Le voleur (Thief) et le mobilier rond existent déjà.
OBJECTIF : deux gardes (Guard extends Vehicle) patrouillent sur un chemin fermé qui contourne le mobilier.
Chaque garde a un cône de vision (rayon + angle réglables). Une jauge de détection monte quand le voleur
est dans le cône et descend sinon ; elle s'affiche au-dessus du garde.
FICHIERS À LIRE : core/vehicle.js (follow, separate, avoid), core/path.js, entities/thief.js, config.js.
FICHIERS À CRÉER/MODIFIER : entities/guard.js, systems/detectionSystem.js, config.js, sketch.js, systems/debugRenderer.js.
CONTRAINTES : appeler follow/separate/avoid existants, ne rien réécrire ; poids dans config.js ;
mode debug (D) montre le cône, le chemin, le point projeté, les forces colorées (avoid rouge, follow bleu, separate orange).
CRITÈRES D'ACCEPTATION : (1) les gardes ne se collent pas ; (2) ils ne traversent aucun obstacle ;
(3) la jauge monte quand je suis dans le cône et pas derrière un garde ; (4) les curseurs admin règlent rayon et angle.
NE PAS FAIRE : pas de machine à états encore (phase 3), ne pas toucher à core/vehicle.js.
EN FIN DE TÂCHE : HANDOVER.md + Rapport pour Claude + Explication pour moi.
```

### Prompt de correction de bug
```
BUG : <ce que je vois> au moment où <action>. Attendu : <comportement>.
Avant de corriger : propose 2 hypothèses sur la cause (quelle force domine ? un poids ? un ordre d'appel ?)
et comment les vérifier avec le mode debug. Puis corrige la plus probable avec le plus petit diff possible.
Ajoute une entrée « Échecs & leçons » dans HANDOVER.md avec la cause réelle.
```

### Prompt « je veux comprendre » (indispensable pour l'oral / le README)
```
Explique-moi, sans modifier le code, comment <Guard.pursuePerfect / offsetPursue / follow> fonctionne ici :
la formule de la force, pourquoi on soustrait la vitesse actuelle, quels paramètres changent le résultat,
et ce que je verrais à l'écran si je double <paramètre>. Donne l'extrait de code concerné avec les numéros de ligne.
```

---

## 11. Checklist finale avant envoi

- [ ] Jeu en ligne (GitHub Pages ou itch.io), lien dans le README
- [ ] Vidéo YouTube 1 à 2 min, lien dans le README
- [ ] README rempli selon `README_SKELETON.md`, traces dans `docs/traces/`
- [ ] Aucun comportement du cours réécrit en double
- [ ] Mode Debug (D) complet, mode Admin (A) avec curseurs, mode Joueur propre
- [ ] `BehaviorManager` utilisé par tous les véhicules mobiles
- [ ] Chaque classe `extends Vehicle`, une classe par fichier
- [ ] Je sais expliquer chaque comportement utilisé, sans regarder le code
- [ ] IDE et modèles d'IA utilisés indiqués dans le README
