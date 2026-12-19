# ADR-002 : calculer la part d'écran cachée par lignes de regard

**Statut** : accepté (2026-12-19)

## Contexte
La démo annonce combien d'écran cache la personne de devant. Le chiffre doit suivre ce que l'on voit.

## Décision
On trace des lignes entre l'œil et une grille de points de l'écran, et on compte celles que coupent la tête, les épaules ou le foulard, simplifiés en ellipses.

## Options rejetées
- **Compter les pixels de l'image rendue** : dépend de la taille de la fenêtre et du regard, impossible à tester sans navigateur.
- **Un chiffre fixe par type de personne** : faux, car la gêne change avec le rang.

## Conséquences
Calcul pur, testé dans `tests/vue.test.ts`. Seule la personne juste devant compte, pas ses voisins. Les ellipses sont une approximation du modèle 3D.

## Fichiers concernés
`src/vue.ts`, `src/gens.ts`, `tests/vue.test.ts`
