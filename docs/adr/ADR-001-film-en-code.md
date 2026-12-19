# ADR-001 : dessiner la salle et le film en code

**Statut** : accepté (2026-12-19)

## Contexte
L'écran doit montrer un film que l'on a le droit de publier, et la salle doit s'éclairer selon l'image.

## Décision
Le film est un programme graphique (shader) de 32 secondes en trois plans. Chaque plan déclare la couleur de lumière qu'il renvoie dans la salle.

## Options rejetées
- **Extrait d'un vrai film** : droits d'auteur.
- **Vidéo libre de droits** : fichier lourd, et il faudrait mesurer la couleur à chaque image.

## Conséquences
Aucun fichier vidéo à charger. Changer de film demande d'écrire du code. Le film n'a pas de son.

## Fichiers concernés
`src/film.ts`, `src/scene.ts`, `src/salle.ts`
