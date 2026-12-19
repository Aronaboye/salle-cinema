import * as THREE from 'three';
import { FORMES, type Voisin } from './vue.ts';

/** Réunit des géométries (position et normale). Tout le monde regarde vers -z. */
export function fusion(gs: THREE.BufferGeometry[]) {
  const pos: number[] = [], nor: number[] = [];
  for (const g0 of gs) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    for (const v of g.attributes.position.array) pos.push(v);
    for (const v of g.attributes.normal.array) nor.push(v);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

export const TISSUS = ['#f2f0ea', '#f2f0ea', '#1f3a5f', '#2f6f57', '#c8952c', '#a8452f', '#3a3d45', '#7d9db5', '#dccdb4', '#5d3b5e'];
export const PEAUX = ['#3d2519', '#4b2f20', '#2e1c13', '#5a3926'];

const sph = (r: number, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
const cap = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 5, 12);

/** `tc` : hauteur du centre de la tête. */
const torse = (tc: number) => fusion([
  cap(0.15, 0.26).scale(1.2, 1, 0.72).translate(0, tc - 0.47, 0.03),
  cap(0.095, 0.2).rotateZ(Math.PI / 2).scale(1, 0.95, 0.95).translate(0, tc - 0.275, 0.04),
  ...[-1, 1].flatMap((s) => [
    cap(0.05, 0.24).rotateZ(s * 0.16).translate(s * 0.225, tc - 0.45, 0.02),
    cap(0.075, 0.34).rotateX(Math.PI / 2).translate(s * 0.1, 0.52, -0.2),
    cap(0.06, 0.34).translate(s * 0.1, 0.24, -0.4),
  ]),
]);
const tete = (tc: number, rx: number, ry: number, a = 20) => fusion([
  sph(1, a, a).scale(rx, ry, 0.104).translate(0, tc, 0),
  new THREE.CylinderGeometry(0.052, 0.064, 0.16, 14).translate(0, tc - 0.15, 0.025),
  ...[-1, 1].flatMap((s) => [
    sph(0.024, 10, 8).scale(0.55, 1.3, 1).translate(s * (rx + 0.004), tc - 0.01, 0.012),
    cap(0.04, 0.2).rotateX(Math.PI / 2).translate(s * 0.25, 0.68, -0.14),
  ]),
]);
const cheveux = (tc: number, rx: number, ry: number, a = 20) =>
  new THREE.SphereGeometry(1, a, a, 0, Math.PI * 2, 0, 1.7).rotateX(0.55).scale(rx + 0.008, ry + 0.009, 0.114).translate(0, tc + 0.004, 0.004);

export const geoTorse = torse(1.18), geoTete = tete(1.18, 0.088, 0.13, 14), geoCheveux = cheveux(1.18, 0.088, 0.13, 14);

/** Tissu du foulard : losanges et points, dans l'esprit d'un wax. */
function tissuFoulard() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#d99a1c'; c.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) {
    const cx = x * 128 + 64, cy = y * 128 + 64;
    const losange = (r: number, k: string) => { c.fillStyle = k; c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.closePath(); c.fill(); };
    losange(58, '#14386b'); losange(40, '#f3e6c4'); losange(27, '#b5352a'); losange(11, '#d99a1c');
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 3); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Boule de tissu plissée. */
function pli(rx: number, ry: number, rz: number, plis: number, creux: number, tors: number, evase = 0) {
  const g = new THREE.SphereGeometry(1, 120, 48), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x), k = 1 - creux + creux * Math.abs(Math.sin(a * plis * 0.5 + v.y * tors)) ** 0.6, e = k * (1 - evase * (0.5 - 0.5 * v.y));
    p.setXYZ(i, v.x * e * rx, v.y * ry, v.z * e * rz);
  }
  g.computeVertexNormals();
  return g;
}

/** La personne assise juste devant. Ses dimensions sont celles du calcul de `vue.ts`. */
export function voisin(qui: Voisin): THREE.Group {
  const g = new THREE.Group();
  if (qui === 'personne') return g;
  const f = FORMES[qui][0];
  const mat = (color: string, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
  const ajouter = (geo: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.Mesh(geo, m); x.receiveShadow = true; g.add(x); };
  ajouter(torse(f.cy), mat({ moyen: '#2f6f57', grand: '#f2f0ea', foulard: '#14386b' }[qui]));
  ajouter(tete(f.cy, f.rx, f.ry, 40), mat('#4b2f20', 0.6));
  if (qui !== 'foulard') { ajouter(cheveux(f.cy, f.rx, f.ry, 40), mat('#14100e', 1)); return g; }
  const tissu = new THREE.MeshStandardMaterial({ map: tissuFoulard(), roughness: 0.7, side: THREE.DoubleSide }), h = FORMES.foulard[1];
  ajouter(pli(0.108, 0.14, 0.128, 10, 0.07, 5).rotateX(0.25).translate(0, f.cy + 0.045, 0.012), tissu);
  // Le haut s'évase, puis un nœud retombe à l'arrière
  ajouter(pli(h.rx * 1.12, h.ry * 1.08, 0.2, 22, 0.2, 2.2, 0.62).rotateX(0.2).translate(0, h.cy, 0.02), tissu);
  for (const s of [-1, 1]) ajouter(pli(0.085, 0.05, 0.03, 10, 0.3, 3).rotateZ(s * 0.42).translate(s * 0.072, f.cy + 0.13, 0.15), tissu);
  ajouter(pli(0.028, 0.034, 0.03, 6, 0.15, 2).translate(0, f.cy + 0.115, 0.165), tissu);
  ajouter(new THREE.TorusGeometry(0.118, 0.026, 12, 60).rotateX(Math.PI / 2 + 0.3).translate(0, f.cy + 0.1, 0.01), tissu);
  return g;
}
