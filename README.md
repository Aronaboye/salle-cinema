# Salle de cinéma en 3D

Par Arona Boye. Choisis ta place, assieds-toi, lance le film, et vois ce que cache la personne assise devant toi.

![La salle vue de haut](docs/images/maquette.jpg)

> Démo : la salle, la séance, les places occupées et les prix sont fictifs. Aucun billet n'est vendu.

## Ce qu'on peut faire
- Survoler les sièges et savoir si la vue est bonne, trop près, trop loin ou trop sur le côté.
- Trouver les meilleures places côte à côte, jusqu'à six.
- S'asseoir et regarder autour de soi.
- **Choisir qui s'assoit devant** : personne, une personne moyenne, une grande, ou un foulard de fête. La démo calcule la part d'écran cachée.
- Lancer le film : la salle s'éteint et l'écran éclaire les fauteuils et les visages.
- Obtenir un billet de démonstration : son QR code rouvre la vue depuis la place.

| Salle éclairée | Pendant le film | Le billet |
|---|---|---|
| ![](docs/images/place.jpg) | ![](docs/images/film.jpg) | ![](docs/images/billet.jpg) |

## Lancer
Il faut Node 22 ou plus récent.

```bash
npm install
npm run dev     # http://localhost:4340
npm test        # plan et qualité de vue
npm run build
```

## Comment la vue est jugée
| Critère | Règle de la démo |
|---|---|
| Distance | Idéal quand l'écran occupe de 42 à 55 degrés en largeur |
| Côté | La note baisse dès que l'on s'écarte du centre |
| Hauteur | Au-delà de 35 degrés vers le haut de l'écran, on lève la tête |
| Personne devant | Lignes de regard entre l'œil et l'écran, coupées par sa tête et ses épaules |

Ces seuils sont des choix de la démo, pas une norme.

## Organisation
| Fichier | Rôle |
|---|---|
| `src/plan.ts` | Dimensions, rangs, sièges |
| `src/vue.ts` | Qualité de vue, part d'écran cachée, recherche de places |
| `src/salle.ts` | Murs, gradins, fauteuils, public |
| `src/gens.ts` | Les personnes et le foulard |
| `src/film.ts` | Le petit film, « Le retour des pirogues » |
| `src/scene.ts` | Caméra et lumière |
| `src/main.ts` | Interface et interactions |
| `outils/film.mjs` | Filme la démo image par image (Chrome et ffmpeg) |

Tout est dessiné en code avec [Three.js](https://threejs.org), le film compris.

## Licence
[MIT](LICENSE). Police Hanken Grotesk sous licence OFL. Règles d'interface : [DESIGN.md](DESIGN.md).
