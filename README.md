# NIGHT HEIST

> Jeu d'infiltration 2D en p5.js : un voleur dans un musée la nuit, des gardes et des caméras. Tout ce qui bouge est piloté par des **steering behaviors** (Craig Reynolds).

**Jouer :** https://safiatirar.github.io/night-heist/ · **Vidéo :** *(https://youtu.be/XqBZeYhe8Bg)* · **Auteure :** Safia TIRAR · **Cours :** Steering Behaviors, M2 IA2 (Michel Buffa)

---

## Ce que j'ai fait

Un jeu complet en 5 niveaux : ramasser 4 diamants dans des vitrines, puis atteindre la sortie avant que les gardes me capturent, que la jauge d'alerte se remplisse ou que le temps soit écoulé. Je peux marcher, me faufiler (`Shift`), sprinter (clic maintenu ou `X`, avec endurance) et lancer une pièce (`Espace`) pour attirer un garde ailleurs. Les niveaux 3 à 5 ajoutent des caméras. L'habillage est dessiné (sprites, éclairage sombre) et le son est synthétisé par code.

## Steering behaviors utilisés

| Comportement | Où | Rôle |
|---|---|---|
| `arrive` | voleur (suit la souris), pièce, gardes | rejoindre un point en freinant |
| `follow` (path following) | gardes en patrouille | ronde sur une boucle fermée |
| `separate` | gardes | ne pas se superposer |
| `avoid` | tous | contourner les meubles |
| `wander` | gardes (enquête, recherche) | fouille naturelle |
| `pursuePerfect` | gardes en poursuite | viser la position future |
| `boundaries` | voleur | rester dans la zone |

Machine à états des gardes : `PATROL → INVESTIGATE → CHASE → SEARCH → RETURN`, chaque état correspondant à un profil de poids dans `config.js`.

## Les améliorations successives

1. Voleur avec inertie (`arrive` + `avoid`), mode debug, panneau admin.
2. Gardes en patrouille, cône de vision bloqué par les meubles, jauge de détection.
3. États des gardes, `BehaviorManager`, bruit du voleur.
4. Boucle de jeu : butin, sortie, alerte, pièce de distraction, victoire et défaite.
5. **5 niveaux** de difficulté croissante (vision, vitesse, alarme, nombre de gardes) avec validation automatique des niveaux (distances, atteignabilité par flood fill).
6. Équilibrage : **sprint et endurance**, temps de réaction des gardes, limite de temps par niveau.
7. Poursuite plus crédible : cible fantôme, vision verrouillée en poursuite.
8. Caméras (niveaux 3 à 5) qui alertent le garde le plus proche.
9. Finition : son synthétisé, éclairage, rendu illustré (sprites), nouvelle interface (HUD, menu, écrans de fin).
10. Réglages avant le rendu : correction des gardes qui se coinçaient contre les décors, circuits de patrouille dégagés, vitesses et temps des niveaux ajustés, mode debug et curseurs réservés à la version admin.

## Ce qui m'a demandé le plus de temps

| Phase | Pourquoi |
|---|---|
| Gardes : vision, états, poursuite (phases 2 et 3) | plusieurs bugs successifs (détail dans `HANDOVER.md`) ; c'est là que j'ai le plus compris les steering behaviors |
| Direction artistique et rendu | un premier essai décevant, puis une maquette de référence, puis les sprites ; un bug d'affichage dû au cache du navigateur |
| Équilibrage des niveaux | d'abord trop facile, puis impossible de fuir : il a fallu un sprint, un temps de réaction et une cible fantôme |
| Son | pas de son au début (restriction des navigateurs, contexte audio) |
| Interface | refaite d'après des maquettes ; la barre du haut a été réglée en plusieurs essais (d'abord trop petite, puis trop grande) |

Mais ce qui m'a vraiment pris du temps, c'est l'**interface et la visualisation**. Au début, ni Codex ni Claude ne comprenaient quel design je voulais obtenir. Même après plusieurs améliorations, voici le meilleur résultat que Codex a généré à partir des prompts de Claude :

![Meilleur rendu initial généré par Codex](assets/raw/Vis_initial.png)

J'ai alors expliqué précisément ce que je voulais à ChatGPT, qui m'a fourni des maquettes :

![Maquette de référence](docs/reference/maquette.png)
![Maquette de l'écran d'échec](docs/reference/ui_failure.png)
![Maquette du HUD](docs/reference/ui_hud.png)
![Maquette du menu](docs/reference/ui_menu.png)
![Maquette de l'écran de victoire](docs/reference/ui_victory.png)

J'ai ensuite envoyé ces maquettes à Claude, qui a rédigé des prompts pour Codex. Le résultat s'est rapproché des maquettes.

## Travail avec les IA

J'ai utilisé plusieurs assistants, avec des rôles séparés :

| Assistant | Rôle | Modèle |
|---|---|---|
| **Claude** (Anthropic) | architecture, plan par phases, rédaction des prompts, relecture des rapports, diagnostic des bugs | Sonnet 5.5 (Free) |
| **ChatGPT** | maquettes artistiques et génération des images (décor, objets, personnages) | GPT-6.1 Sol Max (Plus) |
| **Codex** | écriture du code, tests, commits | GPT-5.6 Medium (Plus) |


Ce qui m'a permis de garder la main : des fichiers de contexte lus à chaque session (`AGENTS.md`, `GAME_SPEC.md`, `HANDOVER.md`), la règle « ne jamais réécrire un comportement de `Vehicle` », une question « Explication pour moi » après chaque tâche et un commit par tâche. Le journal complet des modifications est dans `HANDOVER.md`.

## Perspectives

Pistes que je voudrais ajouter plus tard :

- **Chiens de garde** : un nouveau type de poursuivant, plus rapide et attiré par le bruit.
- **Lasers** : obstacles de sécurité fixes ou mobiles à éviter.
- **Encerclement des gardes** (`offsetPursue`) : en poursuite, les gardes se répartiraient autour du voleur au lieu de le suivre en file.
- **Algorithme génétique ou réseau de neurones** : faire apprendre aux gardes à patrouiller ou à intercepter le voleur.

## Commandes

Souris : se déplacer · `Shift` : furtif · clic maintenu ou `X` : sprint · `Espace` : pièce · `P` : pause · `M` : muet · `R` : recommencer.

Version admin (debug, curseurs de réglage) : ajouter `?admin=1` à l'URL. Raccourcis admin : `D` debug · `A` panneau admin · `L` lumière · `V` vue schématique · `+` / `-` taille de l'interface.

Démarrage direct à un niveau : `?level=3` (combinable : `?admin=1&level=3`).

## Lancer en local

Extension *Live Server* de VS Code, ou `python3 -m http.server 8000` à la racine du projet, puis `http://localhost:8000/`.