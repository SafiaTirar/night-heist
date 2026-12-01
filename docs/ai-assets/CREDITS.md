# Crédits des assets générés

- **Outil de génération d'images** : non renseigné dans les fichiers source fournis par l'utilisateur.
- **Date de préparation G2** : 2026-11-30.
- **Conditions d'utilisation vérifiées (usage académique et public)** : à compléter.
- **Modifications manuelles** : détourage, suppression de frange, recadrage, redimensionnement, découpe du sol et séparation/alignement des planches de marche via `tools/prepare_sprites.py`.
- **Prompts de génération d'images** : non présents dans `CHARACTER_NOTES.txt` ni `characters_manifest.json` ; à compléter par l'auteur des originaux.
- **Consigne d'intégration G2** : personnages directionnels voleur/garde, marche de profil en quatre poses, ancrage aux pieds, lampe alignée et faisceaux ambrés `#ffc46b`.

Les originaux sont conservés dans `assets/raw/`; les fichiers prêts pour le jeu et leur manifeste vivent dans `assets/sprites/`.

## Fond de menu I1

- **Fichier source** : `assets/raw/menu_bg.png`, fourni par l'utilisateur.
- **Date d'intégration** : 2026-11-30.
- **Outil et prompt d'origine** : non communiqués.
- **Préparation** : redimensionnement plafonné à 1920 px de large par `tools/prepare_sprites.py`, sans détourage ni nouvelle génération.

## Son J2

- **Génération** : synthèse procédurale Web Audio (oscillateurs, filtres, enveloppes et bruit).
- **Assets audio externes** : aucun.
- **Licence** : aucun enregistrement ou asset tiers ; aucun crédit/licence audio externe à ajouter.
