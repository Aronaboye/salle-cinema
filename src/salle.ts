import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { fusion, geoCheveux, geoTete, geoTorse, PEAUX, TISSUS } from './gens.ts';
import { ECRAN, GIRON, hasard, PAS, RANGS, SALLE, sol, Z1, type Siege } from './plan.ts';

const ROUGE = '#a51f2a', PALE = '#b9b4b2', ALLEES = [-3.6, 3.6];
const tmp = new THREE.Object3D();
const std = (color: string, roughness = 0.9, plus: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...plus });
const avantRang = (r: number) => Z1 - 0.65 + r * GIRON;

export const geoDossier = fusion([
  new RoundedBoxGeometry(0.53, 0.66, 0.13, 4, 0.055).translate(0, 0.33, 0).rotateX(0.17).translate(0, 0.38, 0.2),
  new RoundedBoxGeometry(0.46, 0.24, 0.07, 4, 0.03).translate(0, 0.5, -0.07).rotateX(0.17).translate(0, 0.38, 0.2),
  new RoundedBoxGeometry(0.5, 0.15, 0.5, 4, 0.05).rotateX(0.06).translate(0, 0.4, -0.06),
]);
const geoBras = fusion([
  ...[-1, 1].flatMap((s) => [
    new RoundedBoxGeometry(0.075, 0.05, 0.42, 2, 0.02).translate((s * PAS) / 2, 0.63, -0.02),
    new THREE.BoxGeometry(0.045, 0.6, 0.3).translate((s * PAS) / 2, 0.3, 0.03),
  ]),
  new THREE.BoxGeometry(0.4, 0.3, 0.3).translate(0, 0.18, 0.02),
]);

/** Panneau mural : bandes géométriques inspirées du pagne tissé. */
function pagne(graine: number) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024;
  const c = cv.getContext('2d')!, al = hasard(graine);
  for (let b = 0; b < 4; b++) {
    const x0 = b * 64;
    c.fillStyle = b % 2 ? '#7d5639' : '#664329'; c.fillRect(x0, 0, 64, 1024);
    for (let y = 0; y < 16; y++) {
      const t = Math.floor(al() * 4), yy = y * 64;
      c.fillStyle = ['#d8b98a', '#2b1c14', '#c59a5d', '#2b1c14'][t];
      if (t === 0) for (let i = 0; i < 4; i++) c.fillRect(x0 + 8 + i * 6, yy + 8 + i * 12, 48 - i * 12, 6);
      if (t === 1) { c.beginPath(); c.moveTo(x0 + 32, yy + 8); c.lineTo(x0 + 56, yy + 32); c.lineTo(x0 + 32, yy + 56); c.lineTo(x0 + 8, yy + 32); c.closePath(); c.fill(); }
      if (t === 2) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect(x0 + 8 + i * 12, yy + 8 + j * 12, 12, 12);
      if (t === 3) { c.fillRect(x0 + 8, yy + 12, 48, 8); c.fillRect(x0 + 8, yy + 44, 48, 8); }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export class Salle {
  groupe = new THREE.Group();
  sieges: Siege[];
  /** Parois masquées quand la caméra est derrière elles : la maquette s'ouvre toute seule. */
  private parois: { g: THREE.Group; p: THREE.Vector3; n: THREE.Vector3 }[] = [];
  private eclaires: { m: THREE.MeshStandardMaterial; force: number; mini: number }[] = [];
  private dossiers: THREE.InstancedMesh;
  private gens: THREE.InstancedMesh[] = [];

  constructor(sieges: Siege[], ecran: THREE.Material) {
    this.sieges = sieges;
    this.gradins(); this.murs(); this.mettreEcran(ecran);
    this.dossiers = new THREE.InstancedMesh(geoDossier, std('#ffffff', 0.75), sieges.length);
    const bras = new THREE.InstancedMesh(geoBras, std('#1c1a1b', 0.6), sieges.length);
    sieges.forEach((s, i) => {
      tmp.position.set(s.x, s.y, s.z); tmp.updateMatrix();
      this.dossiers.setMatrixAt(i, tmp.matrix); bras.setMatrixAt(i, tmp.matrix);
    });
    for (const m of [this.dossiers, bras]) { m.castShadow = m.receiveShadow = true; this.groupe.add(m); }
    this.teinter(null); this.asseoir([], null);
  }

  private lumineux(color: string, force: number, mini = 0) {
    const m = std('#000000', 1, { emissive: color });
    this.eclaires.push({ m, force, mini });
    return m;
  }
  private boite(g: THREE.Object3D, m: THREE.Material, l: number, h: number, p: number, x: number, y: number, z: number) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), m);
    b.position.set(x, y, z); b.receiveShadow = true; g.add(b);
  }

  private gradins() {
    const f = new THREE.Shape();
    f.moveTo(SALLE.devant, -0.35); f.lineTo(SALLE.devant, 0);
    for (let r = 0; r < RANGS; r++) { f.lineTo(avantRang(r), sol(r)); f.lineTo(r === RANGS - 1 ? SALLE.fond : avantRang(r + 1), sol(r)); }
    f.lineTo(SALLE.fond, -0.35); f.closePath();
    // La forme est dans le plan (z, y) : on la tourne pour l'étendre en largeur
    const g = new THREE.ExtrudeGeometry(f, { depth: SALLE.l, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(SALLE.l / 2, 0, 0);
    const m = new THREE.Mesh(g, std('#5b565a', 1)); m.castShadow = m.receiveShadow = true; this.groupe.add(m);

    // Allées : demi-marches et petites lumières au sol
    const marches: [number, number, number, number][] = [], leds: [number, number, number][] = [];
    for (let r = 0; r < RANGS; r++) for (const x of ALLEES) {
      const h = r ? sol(r) - sol(r - 1) : 0;
      if (h > 0.2) marches.push([x, sol(r) - h * 0.75, avantRang(r) - 0.16, h / 2]);
      for (const d of [-0.52, 0.52]) leds.push([x + d, sol(r) + 0.012, avantRang(r) + 0.04]);
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 1, 0.32), std('#716b6e', 1), marches.length);
    marches.forEach(([x, y, z, h], i) => { tmp.position.set(x, y, z); tmp.scale.set(1, h, 1); tmp.updateMatrix(); im.setMatrixAt(i, tmp.matrix); });
    tmp.scale.setScalar(1); im.receiveShadow = true;
    const il = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.02, 0.05), this.lumineux('#ffc78a', 0.6, 1.6), leds.length);
    leds.forEach(([x, y, z], i) => { tmp.position.set(x, y, z); tmp.updateMatrix(); il.setMatrixAt(i, tmp.matrix); });
    this.groupe.add(im, il);
  }

  private paroi(p: [number, number, number], n: [number, number, number]) {
    const g = new THREE.Group(); this.groupe.add(g);
    this.parois.push({ g, p: new THREE.Vector3(...p), n: new THREE.Vector3(...n) });
    return g;
  }

  private murs() {
    const { l, h, devant, fond } = SALLE, mur = std('#5a5353', 1), long = fond - devant, zm = (fond + devant) / 2;
    const nb = 6, pas = (long - 2) / nb;
    for (const s of [-1, 1]) {
      const g = this.paroi([(s * l) / 2, 0, 0], [-s, 0, 0]);
      this.boite(g, mur, 0.2, h + 0.35, long, s * (l / 2 + 0.1), h / 2 - 0.175, zm);
      for (let i = 0; i < nb; i++) {
        const z = devant + 2 + pas * (i + 0.5), rang = THREE.MathUtils.clamp(Math.ceil((z + pas / 2 - Z1) / GIRON), 0, RANGS - 1);
        const bas = sol(rang) + 0.9, ht = h - 0.7 - bas, motif = pagne(i + (s > 0 ? 9 : 1));
        this.boite(g, std('#ffffff', 0.95, { map: motif }), 0.1, ht, pas * 0.72, s * (l / 2 - 0.05), bas + ht / 2, z);
        // La lumière monte sur le panneau depuis une applique cachée
        const e = std('#000000', 1, { emissive: '#ffffff', emissiveMap: motif });
        e.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float basPanneau = 1. - vEmissiveMapUv.y; totalEmissiveRadiance *= (pow(basPanneau, 4.) + .04) * vec3(1., .8, .58);');
        };
        this.eclaires.push({ m: e, force: 2.6, mini: 0.03 });
        const voile = new THREE.Mesh(new THREE.PlaneGeometry(pas * 0.72, ht).rotateY((-s * Math.PI) / 2), e);
        voile.position.set(s * (l / 2 - 0.105), bas + ht / 2, z); g.add(voile);
        this.boite(g, this.lumineux('#ffd9ab', 2.4, 0.05), 0.06, 0.03, pas * 0.72, s * (l / 2 - 0.13), bas - 0.04, z);
      }
    }
    // Avant : mur noir et petite scène
    const av = this.paroi([0, 0, devant], [0, 0, 1]);
    this.boite(av, std('#2a2728', 1), l + 0.4, h + 0.35, 0.2, 0, h / 2 - 0.175, devant - 0.1);
    this.boite(av, std('#37302e', 0.9), l, 0.5, 1.6, 0, 0.25, 0.4);
    // Arrière : fenêtre du projecteur, portes
    const ar = this.paroi([0, 0, fond], [0, 0, -1]), haut = sol(RANGS - 1);
    this.boite(ar, mur, l + 0.4, h + 0.35, 0.2, 0, h / 2 - 0.175, fond + 0.1);
    this.boite(ar, this.lumineux('#fff3dc', 0.8, 3.5), 0.7, 0.32, 0.02, 0, 7.6, fond - 0.01);
    for (const x of ALLEES) {
      this.boite(ar, std('#4d3626', 0.7), 1.6, 2.2, 0.06, x, haut + 1.1, fond - 0.03);
      this.boite(ar, this.lumineux('#35d07f', 1.2, 1), 0.6, 0.16, 0.03, x, haut + 2.4, fond - 0.04);
    }
    // Plafond : caissons et spots
    const pl = this.paroi([0, h, 0], [0, -1, 0]), caisson = std('#4b4545', 1), spot = this.lumineux('#ffe2bd', 3), rond = new THREE.CircleGeometry(0.1, 24).rotateX(Math.PI / 2);
    this.boite(pl, std('#3a3536', 1), l + 0.4, 0.2, long + 0.4, 0, h + 0.1, zm);
    for (let i = 0; i < 6; i++) {
      const z = devant + 3.2 + i * 3.3;
      this.boite(pl, caisson, l - 2, 0.28, 1.5, 0, h - 0.14, z);
      for (let k = -3; k <= 3; k++) { const d = new THREE.Mesh(rond, spot); d.position.set(k * 1.9, h - 0.285, z); pl.add(d); }
    }
  }

  private mettreEcran(mat: THREE.Material) {
    const y = ECRAN.bas + ECRAN.h / 2, e = new THREE.Mesh(new THREE.PlaneGeometry(ECRAN.l, ECRAN.h), mat);
    e.position.set(0, y, 0); this.groupe.add(e);
    this.boite(this.groupe, std('#0b0b0c', 1), ECRAN.l + 0.5, ECRAN.h + 0.5, 0.1, 0, y, -0.07);
  }

  /** `bonnes` : places à garder en rouge, les autres pâlissent. */
  teinter(bonnes: Set<Siege> | null) {
    const c = new THREE.Color();
    this.sieges.forEach((s, i) => this.dossiers.setColorAt(i, c.set(!bonnes || bonnes.has(s) ? ROUGE : PALE)));
    this.dossiers.instanceColor!.needsUpdate = true;
  }

  /** Assoit le public sur les places prises, plus les amis ; les places de `vide` restent libres. */
  asseoir(amis: Siege[], vide: Set<Siege> | null) {
    for (const m of this.gens) { this.groupe.remove(m); m.dispose(); }
    const qui = this.sieges.filter((s) => (!s.libre || amis.includes(s)) && !vide?.has(s)), c = new THREE.Color();
    const parties: [THREE.BufferGeometry, number][] = [[geoTorse, 0.9], [geoTete, 0.65], [geoCheveux, 1]];
    this.gens = parties.map(([g, r]) => new THREE.InstancedMesh(g, std('#ffffff', r), qui.length));
    qui.forEach((s, i) => {
      const al = hasard(s.rang * 100 + s.place), un = <T>(l: T[]) => l[Math.floor(al() * l.length)];
      tmp.position.set(s.x + (al() - 0.5) * 0.05, s.y, s.z); tmp.rotation.set(0, (al() - 0.5) * 0.3, 0); tmp.scale.set(1, 0.97 + al() * 0.05, 1); tmp.updateMatrix();
      const couleurs = [un(TISSUS), un(PEAUX), al() < 0.78 ? '#14100e' : un(TISSUS)];
      this.gens.forEach((m, j) => { m.setMatrixAt(i, tmp.matrix); m.setColorAt(i, c.set(couleurs[j])); });
    });
    tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(1);
    for (const m of this.gens) { m.castShadow = m.receiveShadow = true; this.groupe.add(m); }
  }

  lumiere(lampe: number) { for (const { m, force, mini } of this.eclaires) m.emissiveIntensity = mini + (force - mini) * lampe; }
  ouvrir(cam: THREE.Vector3) {
    for (const { g, p, n } of this.parois) g.visible = (cam.x - p.x) * n.x + (cam.y - p.y) * n.y + (cam.z - p.z) * n.z > 0;
  }
}
