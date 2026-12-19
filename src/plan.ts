/** Plan de la salle, en mètres. L'écran est en z = 0, le public regarde vers -z. */
export const ECRAN = { l: 14, h: 5.86, bas: 1.4 };
export const RANGS = 14, GIRON = 1.15, Z1 = 5, PAS = 0.6, ALLEE = 1.2, BLOCS = [4, 10, 4];
export const SALLE = { l: 16, h: 8.8, devant: -0.5, fond: Z1 - 0.65 + RANGS * GIRON + 1.5 };
export const OEIL = 1.18, PRIX = 4000;

export interface Siege { rang: number; place: number; bloc: number; x: number; y: number; z: number; libre: boolean }

/** Pente douce devant, plus forte à partir du quatrième rang. */
export const sol = (r: number) => (r < 4 ? r * 0.15 : 0.45 + (r - 3) * 0.3);
export const lettre = (rang: number) => String.fromCharCode(64 + rang);

export function hasard(graine: number) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function creerSieges(): Siege[] {
  const sieges: Siege[] = [], alea = hasard(2027), total = BLOCS.reduce((a, b) => a + b) * PAS + (BLOCS.length - 1) * ALLEE;
  for (let r = 0; r < RANGS; r++) {
    let x = -total / 2, place = 0, pris = false;
    BLOCS.forEach((n, bloc) => {
      for (let i = 0; i < n; i++) {
        if (i === 0 || alea() < 0.42) pris = alea() < (r < 3 ? 0.12 : 0.4);
        sieges.push({ rang: r + 1, place: ++place, bloc, x: x + PAS / 2, y: sol(r), z: Z1 + r * GIRON, libre: !pris });
        x += PAS;
      }
      x += ALLEE;
    });
  }
  return sieges;
}
