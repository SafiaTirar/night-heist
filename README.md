# NIGHT HEIST — <titre final>

> Jeu d'infiltration en p5.js où voleur, gardes, chiens et caméras sont pilotés par des **steering behaviors** (Craig Reynolds, GDC 1999).

**Jouer (URL GitHub Pages prévue)** : [safiatirar.github.io/night-heist](https://safiatirar.github.io/night-heist/) · **Vidéo (1-2 min)** : <lien YouTube> · **Auteur(e)** : <nom> · **Cours** : M2 IA2, Michel Buffa

---

## 🔎 À regarder en priorité

(Cette section est pour le prof. 5 lignes maximum, avec des liens.)

1. **Le comportement dont je suis la plus fière** : <ex : l'encerclement `offsetPursue`> → [`entities/guard.js`](entities/guard.js#L<ligne>)
2. **La machine à états des gardes pilotée par le BehaviorManager** → [`systems/` + `core/behaviorManager.js`](core/behaviorManager.js)
3. **L'évolution des gardes entre les nuits (ADN)** → [`systems/evolutionManager.js`](systems/evolutionManager.js) · résultat observé : <phrase>
4. **Les traces de mes versions ratées** → [section Traces](#traces-des-versions-ratées-et-intermédiaires)
5. **Mode Debug (touche `D`) et mode Admin (touche `A`)** → [section Modes](#modes)

---

## 1. Ce que j'ai fait

(Description concrète en 10 lignes : le jeu, les entités, la boucle de jeu, ce qui est jouable.)

## 2. Pourquoi ces choix

- Pourquoi un jeu d'infiltration : <raison personnelle>
- Pourquoi ces comportements : <un paragraphe, lien avec les cours>
- Pourquoi l'évolution par ADN et pas un réseau de neurones : <raison honnête : lisibilité, démo, temps>

## 3. Steering behaviors utilisés (le tableau que le prof lira en premier)

| Comportement | Où | Pourquoi ici | Réglage retenu et pourquoi |
|---|---|---|---|
| `arrive` | `Thief` | inertie douce du voleur | `slowingRadius = …` |
| `follow` | `Guard` (PATROL) | ronde fidèle | |
| `separate` | `Guard`, `Dog` | éviter le troupeau | |
| `avoid` | tous | mobilier rond | |
| `pursuePerfect` | `Guard` (CHASE) | interception | |
| `wander` | `Guard` (SEARCH), `Dog` | fouille naturelle | |
| `offsetPursue` (**nouveau**) | `Guard` (CHASE à plusieurs) | encerclement | |
| `boundaries` | `Thief`, `Guard` | murs | |

**Machine à états des gardes** : <schéma ou tableau + 3 lignes d'explication>

## 4. Points remarquables

- <point 1, avec capture ou GIF>
- <point 2>
- <point 3>

## 5. Ce qui m'a demandé le plus de temps

<Un vrai chiffre approximatif et une explication, ex : « 6 h sur l'équilibrage des poids avoid/follow, parce que… ».>

## 6. Difficultés rencontrées et comment je les ai résolues

| Difficulté | Symptôme visible | Cause réelle | Résolution |
|---|---|---|---|
| | | | |

## 7. Ce dont je suis le plus fière

<Honnête et personnel.>

## 8. Traces des versions ratées et intermédiaires

(Le prof a dit que ça l'intéresse. Une entrée = une image ou une vidéo + 2 lignes.)

| Date | Trace | Ce qui s'est passé |
|---|---|---|
| <date> | `docs/traces/<fichier>.png` | <ex : les gardes se superposaient quand `separate` était à 0> |

## 9. Modes

- **Joueur** : menu → difficulté Facile / Normal / Cauchemar.
- **Admin** (`A` ou `?admin=1`) : curseurs pour tous les paramètres, presets sauvegardables.
- **Debug** (`D`) : cônes de vision, vecteurs de chaque force (code couleur : …), état des gardes, ADN.

## 10. Comment jouer

Contrôles : souris pour se déplacer, `Shift` marcher lentement, `Espace` lancer une pièce, `D` debug, `A` admin, `P` pause.

## 11. Lancer en local

Extension Live Server de VS Code ou `python3 -m http.server 8000` à la racine, puis `http://localhost:8000/`.

### Publier sur GitHub Pages

Le jeu est un site statique autonome : `index.html`, les scripts, p5.js et tous les sprites nécessaires sont versionnés à la racine du dépôt. Aucun build ni workflow GitHub Actions n'est nécessaire.

1. Ouvrir le dépôt `SafiaTirar/night-heist` sur GitHub.
2. Aller dans **Settings → Pages**.
3. Dans **Build and deployment**, choisir **Source: Deploy from a branch**.
4. Choisir **Branch: `main`** et **Folder: `/(root)`**, puis cliquer **Save**.
5. Attendre la fin du déploiement Pages, puis ouvrir `https://safiatirar.github.io/night-heist/`.

Cette adresse est l'URL prévue d'après le remote Git ; elle ne doit être considérée comme publiée et vérifiée qu'après activation de Pages et réussite du déploiement. Le fichier `.nojekyll` désactive le traitement Jekyll pour servir les fichiers statiques tels quels.

Pour reproduire le contrôle local de la racine et du préfixe de projet, lancer deux serveurs puis le test navigateur :

```bash
# Terminal 1, à la racine de night-heist
python3 -m http.server 8000

# Terminal 2, dans le dossier parent de night-heist
python3 -m http.server 8001

# Terminal 3, à la racine de night-heist
node tools/pages_smoke_test.mjs \
  http://127.0.0.1:8000/ \
  http://127.0.0.1:8001/night-heist/
```

## 12. Outils et IA utilisés

- IDE : <…>
- Modèles / agents d'IA : <Codex (modèle), Claude (modèle), …> et pour quoi chacun a servi.
- Fichiers de contexte fournis aux assistants : `AGENTS.md`, `GAME_SPEC.md`, `HANDOVER.md`.
- Ce que j'ai écrit moi-même / ce que l'IA a généré et que j'ai compris et corrigé : <honnête>.

## 13. Structure du projet

(Arbre de fichiers commenté, 1 ligne par dossier.)

## 14. Crédits

Craig Reynolds (steering behaviors), Daniel Shiffman / *The Nature of Code*, le cours de Michel Buffa. Les sprites PNG préparés depuis les générations documentées dans [`docs/ai-assets/CREDITS.md`](docs/ai-assets/CREDITS.md) sont autorisés ; aucun asset n'intervient dans les collisions ou les steering behaviors.
