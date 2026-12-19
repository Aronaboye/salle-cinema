import qrcode from 'qrcode-generator';
import { lettre, PRIX, type Siege } from './plan.ts';

export const SEANCE = 'Samedi 3 avril 2027, 21 h';
export const francs = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0')}\u00a0F\u00a0CFA`;

/** Dessine le billet. Le QR code rouvre la vue depuis ces places. */
export function dessinerBillet(cv: HTMLCanvasElement, film: string, g: Siege[], avis: string, lien: string) {
  const L = 1520, H = 700, M = 80, c = cv.getContext('2d')!;
  cv.width = L; cv.height = H;
  const texte = (t: string, x: number, y: number, taille: number, graisse = 400, couleur = '#5c5e62') => {
    c.font = `${graisse} ${taille}px 'Hanken Grotesk Variable', Arial, sans-serif`;
    c.fillStyle = couleur;
    c.fillText(t, x, y);
  };
  const encre = '#171a20', dernier = g[g.length - 1];
  c.fillStyle = '#fff'; c.fillRect(0, 0, L, H);

  texte('Salle de démonstration', M, 128, 32);
  texte(film, M - 3, 208, 72, 500, encre);
  texte(SEANCE, M, 268, 32);

  c.fillStyle = '#eeeeee'; c.fillRect(M, 336, L - 2 * M - 400, 2);

  const cases: [string, string][] = [['Rang', lettre(g[0].rang)], [g.length > 1 ? 'Places' : 'Place', g.length > 1 ? `${g[0].place} à ${dernier.place}` : String(g[0].place)], ['Prix', francs(PRIX * g.length)]];
  cases.forEach(([t, v], i) => {
    const x = M + [0, 190, 440][i];
    texte(t, x, 412, 28);
    texte(v, x, 468, 46, 500, encre);
  });
  texte(avis, M, 556, 32, 400, encre);
  texte('Démo, sans valeur', M, 612, 28);

  const qr = qrcode(0, 'M');
  qr.addData(lien); qr.make();
  const n = qr.getModuleCount(), T = 320, q = T / n, x0 = L - M - T, y0 = 104;
  c.fillStyle = encre;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) c.fillRect(x0 + x * q, y0 + y * q, q + 0.5, q + 0.5);
  texte('Scanne pour voir', x0, 478, 28);
  texte('depuis ta place', x0, 516, 28);
}
