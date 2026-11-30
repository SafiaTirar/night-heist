# ASSET PACK — Night Heist (option B : sprites générés + code)

Tu génères les images avec **l'outil qui a produit ta maquette**. Je ne peux pas générer d'images moi-même ; je peux en relire pour vérifier la cohérence.

## 1. Règles de génération

1. **Joins la maquette à chaque génération** et écris « match the style, materials and camera angle of the attached reference ». C'est le moyen le plus fiable d'avoir un style cohérent.
2. **Un objet par génération**, dans la même conversation de l'outil si possible.
3. **Commence par 3 images** (display_full, column, plant), envoie-les-moi pour vérifier avant de générer le reste.
4. **Sauvegarde les originaux** dans `assets/raw/` avec les noms exacts de la section 4 (sans accents ni espaces, extension `.png`).
5. **Un objet vide ne se « corrige » pas** : pour `display_empty`, demande à l'outil de modifier `display_full` (même image, sans le diamant) pour garder exactement le même cadrage.
6. Garde **le même angle de caméra** pour tous les objets (voir style bible). Un objet vu de trop haut ou de trop bas sera visiblement incohérent dans le jeu.
7. Note l'**outil, le modèle, la date et chaque prompt utilisé** dans `docs/ai-assets/CREDITS.md` (le prof veut savoir quels modèles tu utilises, et tu dois vérifier les conditions d'utilisation de l'outil pour un usage académique et public).

## 2. Style bible (à coller au début de chaque prompt)

```
Game asset for a stylized 2D night-museum infiltration game. Painterly semi-realistic render, soft volumetric lighting,
deep navy-blue palette with warm brass and gold accents. Main light: a warm lamp from the upper left, subtle cool blue
rim light on the opposite side. Camera: slightly oblique top-down view, about 55 degrees above the horizon, exactly the
same camera angle as the attached reference image. One single isolated object, fully visible with an 8% margin,
centered, its base resting at the bottom of the image. NO floor, NO cast shadow on the ground, NO background scene,
NO text, NO watermark, NO frame. Match the style, materials, proportions and color grading of the attached reference
mockup. Square 1024x1024.
```

## 3. Fond et détourage

- **Si l'outil sait produire un PNG transparent**, demande-le : `Background: fully transparent (PNG with alpha).`
- **Sinon**, demande un fond uni parfaitement plat : `Background: perfectly flat solid #00FF00 green, no gradient, no shadow, no glow.` Pour les objets qui contiennent du vert ou du turquoise (plante, fontaine, sortie ouverte), utilise `#FF00FF` (magenta) à la place.
- Codex fera le détourage avec un script (`tools/prepare_sprites.py`) à partir de la couleur de fond que tu indiques dans `tools/sprites.json`.

## 4. Les images à générer

### Étape 1 — Décor et objets (priorité)

| Fichier | Contenu | Fond conseillé |
|---|---|---|
| `column.png` | colonne cannelée épaisse | vert |
| `statue_bust.png` | buste en marbre sur piédestal | vert |
| `plant.png` | plante dense, gros pot opaque en laiton | magenta |
| `urn.png` | grande urne violette à motifs dorés | vert |
| `display_full.png` | vitrine cylindrique avec diamant | vert |
| `display_empty.png` | même vitrine, vide | vert |
| `fountain.png` | fontaine ronde à eau turquoise | magenta |
| `round_table.png` | table ronde à marqueterie | vert |
| `exit_closed.png` | arche dorée, porte fermée, voyant rouge | vert |
| `exit_open.png` | même arche, portes entrouvertes, lumière verte | magenta |
| `diamond.png` | icône de diamant violet (HUD, vol vers le compteur) | vert |
| `floor_marble.png` | sol de marbre bleu nuit vu de dessus, tuile 1024 | aucun (image pleine) |
| `wall_strip.png` | mur du fond avec tableaux (panorama large) | aucun (image pleine) |
| `carpet_navy_gold.png` | tapis bleu nuit à motifs dorés vu de dessus | transparent ou vert |

Optionnel : `statue_figure.png`, `coin.png`.

### Étape 2 — Personnages (après l'étape 1)

| Fichier | Contenu |
|---|---|
| `thief_down.png`, `thief_up.png`, `thief_right.png` | voleur vu de face, de dos, de profil droit (le profil gauche sera le miroir) |
| `guard_down.png`, `guard_up.png`, `guard_right.png` | idem pour le garde |
| Optionnel : `thief_walk_right.png`, `guard_walk_right.png` | planche de 4 images de marche en ligne |

## 5. Prompts par objet (anglais, à ajouter après la style bible et la ligne de fond)

**column** — `A thick fluted marble column on a square plinth, carved capital, thin gold ring, light cream-gray stone, tall: its height is about 3 times its base width.`

**statue_bust** — `A white marble classical bust of a woman on a tall cylindrical pedestal with a gold ring at its base, the pedestal in navy blue and gold. Height about 2.4 times the pedestal width.`

**plant** — `A dense lush tropical plant with large glossy green leaves in a big round opaque brass-gold pot. The foliage is wide and thick enough to hide a person behind it. Height about 1.6 times the pot width.`

**urn** — `A large decorative purple ceramic urn with gold floral motifs, standing on a low round black-and-gold base. Height about 1.8 times the base width.`

**display_full** — `A cylindrical museum display case: an opaque navy-blue round pedestal with gold trim, a transparent glass bell dome with soft reflections, and inside it a violet diamond resting on a small dark red velvet cushion, with a gleaming violet glint. Height about 1.8 times the base width.`

**display_empty** — *(modification de l'image précédente)* `Edit the attached image: keep the exact same display case, same framing, same angle, same size and materials, but remove the diamond so that the velvet cushion is empty.`

**fountain** — `A low wide round stone fountain with a turquoise water basin and a small central tier spouting a thin jet of water, carved stone rim. Height about 0.8 times its width.`

**round_table** — `A round wooden table with a sunburst marquetry top, dark wooden base and brass trim. Height about 0.7 times its width.`

**exit_closed** — `A gilded stone arch doorway seen from the front, slightly from above, closed dark wooden double door, small red indicator light and a padlock, brass details. Width about 1.2 times its height.`

**exit_open** — `Same doorway as the attached image, same framing, but the double doors are ajar and intense green light pours out from inside; the indicator light is green.`

**diamond** — `A single faceted violet diamond, glowing softly, three-quarter view, clean icon style for a game interface. Square 512x512.`

**floor_marble** — *(pas de style bible objet)* `Top-down orthographic view (camera straight above) of a deep navy-blue polished marble floor with fine pale veins and very faint tile joints, subtle noise, even lighting, no objects, no light hotspots, no vignette, seamless tileable texture. Square 1024x1024.`

**wall_strip** — `Straight-on elevation view of a museum back wall strip, very wide panoramic: dark navy wainscoting with gold molding, flat pilasters every few hundred pixels, three gilded framed landscape paintings each lit by a small brass picture light, a thin gold baseboard at the bottom, horizontally repeatable at the left and right edges. Panoramic ratio about 8:1.` *(recadre ensuite)*

**carpet_navy_gold** — `Top-down orthographic view of a rectangular navy-blue carpet with intricate gold floral ornaments, a central gold medallion, a double gold border and a small fringe on the two short sides. Perfectly flat, no shadow, no folds, isolated. Ratio 3:1.`

**thief (3 vues)** — style bible + `A young thief with a blue hood and dark blue outfit, brown sack on the back, light blue rim light, neutral standing pose, compact stylized proportions (large head, small body). Render the same character three times on one image: front view, back view, and right side view, same scale and same proportions.`

**guard (3 vues)** — style bible + `A museum night guard in a dark navy uniform with an orange-and-gold cap, holding a flashlight pointed forward, neutral standing pose, compact stylized proportions. Same character three times on one image: front, back, right side view.`

**walk cycle (optionnel)** — `Same character as the attached image, right side view, a 4-frame walk cycle in a single horizontal row, same scale and same ground line in every frame.`

## 6. Contrôle qualité avant de donner les images à Codex

- [ ] Même **angle de caméra** et même **éclairage** (chaud en haut à gauche) sur tous les objets.
- [ ] **Pas d'ombre au sol** ni de sol dans l'image (le code dessine l'ombre).
- [ ] La **base de l'objet touche le bas** de l'image et on voit nettement son emprise.
- [ ] **Pas de texte**, ni de filigrane.
- [ ] Les proportions hauteur/largeur sont à peu près celles demandées.
- [ ] `display_full` et `display_empty` ont **exactement le même cadrage**.
- [ ] Le sol se **répète sans coupure visible** (sinon Codex le fondra).
- [ ] Les couleurs restent dans la palette (bleu nuit, laiton, violet, vert de sortie).

## 7. À écrire dans les crédits (`docs/ai-assets/CREDITS.md`)

```
Outil de génération d'images : <nom et version>
Date(s) de génération : <…>
Conditions d'utilisation vérifiées (usage académique / public) : <oui, lien>
Modifications manuelles : <détourage, recadrage, …>
Prompts : voir ASSET_PACK.md (section 5)
```
