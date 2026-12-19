# Salle de cinéma en 3D (dépôt salle-cinema)

Démo « vois ta place avant la séance », même série que `sama-toogu`. Vite, TypeScript, Three.js, sans framework. Code et textes en français.

- Lancer : `npm run dev` (port 4340). Tests : `npm test`. Captures : `node outils/vue.mjs <dossier>`. Vidéos : `node outils/film.mjs vertical|horizontal`.
- Parcours de contrôle : `node outils/fumee.mjs [adresse]`.
- `?film` fige l'horloge : l'animation n'avance que par `film.image(dt)`.
- `FORMES` dans `src/vue.ts` sert au calcul et au modèle 3D : changer les deux ensemble.
- Interface : suivre `DESIGN.md`. Aucun logo : seul le nom « Arona Boye » signe la page.
- La mention « Démo, salle, film et prix fictifs » et « Démo, sans valeur » sur le billet restent visibles. Ni marque réelle, ni paiement, ni collecte de données.

## Décisions d'architecture
Voir `docs/adr/`. Les lire avant de changer le rendu, le film ou d'ajouter un service externe.
