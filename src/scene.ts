import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Film } from './film.ts';
import { voisin } from './gens.ts';
import { ECRAN, GIRON, OEIL, SALLE, sol, type Siege } from './plan.ts';
import { Salle } from './salle.ts';
import type { Voisin } from './vue.ts';

export type Vue = { type: 'maquette' } | { type: 'place'; siege: Siege };
interface Pose { pos: THREE.Vector3; q: THREE.Quaternion; fov: number; cible: THREE.Vector3 }

const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { clamp: borne, lerp, smoothstep } = THREE.MathUtils;
const HAUT = new THREE.Vector3(0, 1, 0), CENTRE = new THREE.Vector3(0, ECRAN.bas + ECRAN.h / 2, 0);
const JOUR = new THREE.Color('#eeeeee'), NUIT = new THREE.Color('#171a20');
const BLANC = new THREE.Color('#fff6ea');
const doux = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export class Scene {
  rendu: THREE.WebGLRenderer;
  camera = new THREE.PerspectiveCamera(34, 1, 0.1, 300);
  film = new Film();
  salle: Salle;
  vue: Vue = { type: 'maquette' };
  theta = innerWidth < innerHeight ? 0.14 : 0.5; phi = innerWidth < innerHeight ? 0.66 : 0.98; zoom = 1; lacet = 0; tangage = 0; focale = 1;
  /** Vrai dès que la personne a tourné la maquette : elle ne bouge plus toute seule. */
  touche = false;
  pixels = 1.75;
  /** Place prise par la barre du bas et par le haut de la page, en pixels. */
  decalageBas = 0; decalageHaut = 0;
  /** 1 = salle éclairée, 0 = film en cours. */
  lampe = 1; private lampeVisee = 1;
  private scene = new THREE.Scene();
  private fond = new THREE.Color();
  private ciel = new THREE.HemisphereLight('#fff6ea', '#8d7468', 1);
  private plafond = new THREE.DirectionalLight('#fff1dd', 1);
  private halo = new THREE.RectAreaLight('#fff', 1, ECRAN.l, ECRAN.h);
  private terre: THREE.Mesh<THREE.BufferGeometry, THREE.ShadowMaterial>;
  private devant?: THREE.Group;
  private depart?: Pose; private avance = 1; private duree = 1; private horloge = 0; private glisse = 0;

  constructor(toile: HTMLCanvasElement, sieges: Siege[]) {
    RectAreaLightUniformsLib.init();
    this.rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
    this.rendu.toneMapping = THREE.ACESFilmicToneMapping;
    this.rendu.shadowMap.enabled = true;
    this.rendu.shadowMap.type = THREE.PCFShadowMap;
    this.rendu.shadowMap.autoUpdate = false;
    this.salle = new Salle(sieges, this.film.mat);
    const p = this.plafond, c = p.shadow.camera;
    c.left = c.bottom = -17; c.right = c.top = 17; c.near = 1; c.far = 70;
    p.position.set(-7, 30, 21); p.target.position.set(0, 0, 11); p.castShadow = true;
    p.shadow.mapSize.setScalar(innerWidth < 800 ? 2048 : 4096); p.shadow.bias = -0.0004; p.shadow.normalBias = 0.02;
    this.halo.position.copy(CENTRE).setZ(0.05); this.halo.lookAt(0, 2.5, 12);
    this.terre = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.14 }));
    this.terre.position.y = -0.36; this.terre.receiveShadow = true;
    this.scene.background = this.fond;
    this.scene.add(this.salle.groupe, this.ciel, p, p.target, this.halo, this.terre);
    addEventListener('resize', () => this.cadrer());
    this.cadrer(); this.ombres();
  }

  cadrer() {
    this.rendu.setPixelRatio(Math.min(devicePixelRatio, this.pixels));
    this.rendu.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
  }
  ajouter(o: THREE.Object3D) { this.scene.add(o); }
  ombres() { this.rendu.shadowMap.needsUpdate = true; }
  get arrive() { return this.avance >= 1; }

  aller(v: Vue, duree = 2.6) {
    this.depart = { pos: this.camera.position.clone(), q: this.camera.quaternion.clone(), fov: this.camera.fov, cible: this.pose().cible };
    this.vue = v; this.avance = calme ? 1 : 0; this.duree = duree;
    this.lacet = this.tangage = 0; this.focale = 1;
  }

  /** Installe la personne assise juste devant la place `s`. */
  placerDevant(qui: Voisin, s: Siege | null) {
    if (this.devant) this.scene.remove(this.devant);
    this.devant = undefined;
    if (!s || s.rang === 1) return;
    this.devant = voisin(qui);
    this.devant.position.set(s.x, sol(s.rang - 2), s.z - GIRON);
    this.scene.add(this.devant);
  }

  eteindre(oui: boolean) {
    if (oui && this.lampe === 1) this.film.temps = 0;
    this.lampeVisee = oui ? 0 : 1;
  }

  private pose(): Pose {
    const asp = this.camera.aspect, pos = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4();
    if (this.vue.type === 'maquette') {
      const portrait = asp < 1, cible = new THREE.Vector3(0, portrait ? 1.6 : 2.2, (SALLE.fond + SALLE.devant) / 2 - 0.3);
      const d = (portrait ? 37 / asp : 57) * this.zoom, a = this.theta + (this.touche || calme ? 0 : Math.sin(this.horloge * 0.25) * 0.1);
      pos.set(Math.sin(a) * Math.sin(this.phi), Math.cos(this.phi), Math.cos(a) * Math.sin(this.phi)).multiplyScalar(d).add(cible);
      m.lookAt(pos, cible, HAUT);
      return { pos, q: q.setFromRotationMatrix(m), fov: 34, cible };
    }
    const s = this.vue.siege;
    pos.set(s.x, s.y + OEIL, s.z);
    m.lookAt(pos, CENTRE, HAUT);
    const e = new THREE.Euler().setFromRotationMatrix(m, 'YXZ');
    e.y += this.lacet; e.x = borne(e.x + this.tangage, -1.2, 1.2); e.z = 0;
    return { pos, q: q.setFromEuler(e), fov: borne((asp < 1 ? 86 : 54) * this.focale, 18, 95), cible: CENTRE };
  }

  /** Avance l'animation de `dt` secondes puis dessine. */
  image(dt: number) {
    this.horloge += dt;
    if (this.avance < 1) this.avance = Math.min(1, this.avance + dt / this.duree);
    if (this.lampe !== this.lampeVisee) {
      const pas = dt / 1.8, e = this.lampeVisee - this.lampe;
      this.lampe = calme || Math.abs(e) <= pas ? this.lampeVisee : this.lampe + Math.sign(e) * pas;
    }
    if (this.lampe < 1) this.film.avancer(dt);

    // Lumière : la salle s'éteint pendant que l'écran prend le relais
    const l = smoothstep(this.lampe, 0, 1), t = doux(this.avance), dedans = this.vue.type === 'place' ? t : 1 - t;
    const force = this.film.image(1 - l, l, this.halo.color);
    this.halo.intensity = force * lerp(5, 2.4, l);
    // Pendant le film, la lumière de l'écran rebondit un peu partout
    this.ciel.color.copy(this.halo.color).lerp(BLANC, l); this.ciel.intensity = force * (1 - l) * 0.42 + l * lerp(3.4, 2.5, dedans);
    this.plafond.intensity = l * lerp(2.9, 2.1, dedans);
    this.salle.lumiere(l);
    this.fond.lerpColors(NUIT, JOUR, l);
    this.terre.material.opacity = 0.14 * l;

    const p = this.pose(), cam = this.camera;
    if (this.depart && this.avance < 1) {
      cam.position.lerpVectors(this.depart.pos, p.pos, t);
      // Le regard glisse du centre de la salle vers l'écran, sans jamais quitter la salle
      cam.up.copy(HAUT); cam.lookAt(new THREE.Vector3().lerpVectors(this.depart.cible, p.cible, t));
      cam.quaternion.slerpQuaternions(this.depart.q, cam.quaternion.clone(), smoothstep(t, 0, 0.3));
      cam.fov = lerp(this.depart.fov, p.fov, t);
    } else { cam.position.copy(p.pos); cam.quaternion.copy(p.q); cam.fov = p.fov; }
    const g = (this.decalageBas - this.decalageHaut) / 2;
    this.glisse = this.arrive ? g : this.glisse + (g - this.glisse) * Math.min(1, dt * 4);
    // De loin, on recule le plan proche pour garder une profondeur précise
    cam.near = Math.max(0.1, (cam.position.y - 12) * 0.6);
    cam.setViewOffset(innerWidth, innerHeight, 0, this.glisse, innerWidth, innerHeight);
    cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    this.salle.ouvrir(cam.position);
    this.rendu.render(this.scene, cam);
  }
}
