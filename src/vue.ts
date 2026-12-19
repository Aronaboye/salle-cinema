import { ECRAN, GIRON, OEIL, type Siege } from './plan.ts';

const deg = (r: number) => (r * 180) / Math.PI;
const borne = (x: number) => Math.min(Math.max(x, 0), 1);

export interface Avis { note: number; texte: string; bonne: boolean; largeur: number; cote: number; haut: number }

/** Juge une place : angle occupé par l'écran, décalage sur le côté, hauteur du regard. */
export function juger(s: Pick<Siege, 'x' | 'y' | 'z'>): Avis {
  const largeur = deg(Math.atan2(ECRAN.l / 2 - s.x, s.z) + Math.atan2(ECRAN.l / 2 + s.x, s.z));
  const cote = deg(Math.atan2(Math.abs(s.x), s.z));
  const haut = deg(Math.atan2(ECRAN.bas + ECRAN.h - s.y - OEIL, s.z));
  const note = borne(1 - Math.max(0, largeur - 55) / 50 - Math.max(0, 42 - largeur) / 30) * borne(1 - Math.max(0, cote - 4) / 50) * borne(1 - Math.max(0, haut - 25) / 40);
  const texte = haut > 35 ? 'Trop près, tu lèveras la tête' : cote > 22 ? 'Trop sur le côté' : largeur < 40 ? 'Un peu loin' : note >= 0.85 ? 'Très bonne vue' : note >= 0.7 ? 'Bonne vue' : largeur > 62 ? 'Un peu près' : 'Un peu sur le côté';
  return { note, texte, bonne: note >= 0.7 && largeur >= 40, largeur, cote, haut };
}

export type Voisin = 'personne' | 'moyen' | 'grand' | 'foulard';
/** Formes qui peuvent cacher l'écran : hauteur du centre au-dessus du sol, demi-largeur, demi-hauteur. */
export const FORMES: Record<Voisin, { cy: number; rx: number; ry: number }[]> = {
  personne: [],
  moyen: [{ cy: 1.18, rx: 0.088, ry: 0.13 }, { cy: 0.9, rx: 0.23, ry: 0.12 }],
  grand: [{ cy: 1.34, rx: 0.092, ry: 0.135 }, { cy: 1.05, rx: 0.26, ry: 0.13 }],
  foulard: [{ cy: 1.18, rx: 0.088, ry: 0.13 }, { cy: 1.38, rx: 0.22, ry: 0.15 }, { cy: 0.9, rx: 0.22, ry: 0.12 }],
};

/** Part de l'écran cachée par la personne assise juste devant, de 0 à 1. */
export function partCachee(s: Pick<Siege, 'x' | 'y' | 'z'>, ySolDevant: number, qui: Voisin): number {
  const NX = 140, NY = 59, oeil = s.y + OEIL; let n = 0;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    // Point de l'écran, ramené par la ligne de regard dans le plan de la personne de devant
    const px = ((i + 0.5) / NX - 0.5) * ECRAN.l, py = ECRAN.bas + ((j + 0.5) / NY) * ECRAN.h, k = GIRON / s.z;
    const dx = (px - s.x) * k, y = oeil + (py - oeil) * k - ySolDevant;
    if (FORMES[qui].some((f) => (dx / f.rx) ** 2 + ((y - f.cy) / f.ry) ** 2 < 1)) n++;
  }
  return n / (NX * NY);
}

/** `n` places libres côte à côte contenant `s`, les mieux centrées sur `s`. */
export function groupeAutour(sieges: Siege[], s: Siege, n: number): Siege[] | null {
  const rang = sieges.filter((t) => t.rang === s.rang && t.bloc === s.bloc);
  const i = rang.indexOf(s); let mieux: Siege[] | null = null, ecart = Infinity;
  for (let a = Math.max(0, i - n + 1); a <= i && a + n <= rang.length; a++) {
    const g = rang.slice(a, a + n), e = Math.abs(a + (n - 1) / 2 - i);
    if (g.every((t) => t.libre) && e < ecart) { ecart = e; mieux = g; }
  }
  return mieux;
}

/** Les meilleures places libres pour `n` personnes : c'est la moins bonne place du groupe qui compte. */
export function meilleurGroupe(sieges: Siege[], n: number): Siege[] | null {
  let mieux: Siege[] | null = null, note = -1;
  for (const s of sieges) {
    const g = groupeAutour(sieges, s, n); if (!g) continue;
    const k = Math.min(...g.map((t) => juger(t).note));
    if (k > note) { note = k; mieux = g; }
  }
  return mieux;
}
