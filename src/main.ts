import '@fontsource-variable/hanken-grotesk';
import './style.css';
import * as THREE from 'three';
import { dessinerBillet, francs, SEANCE } from './billet.ts';
import { TITRE } from './film.ts';
import { creerSieges, GIRON, lettre, PRIX, sol, type Siege } from './plan.ts';
import { geoDossier } from './salle.ts';
import { Scene } from './scene.ts';
import { groupeAutour, juger, meilleurGroupe, partCachee, type Voisin } from './vue.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const toile = $<HTMLCanvasElement>('toile'), bulle = $('bulle'), billet = $<HTMLDialogElement>('billet');
const MAX = 6, borne = THREE.MathUtils.clamp;

await Promise.all([400, 500].map((g) => document.fonts.load(`${g} 40px 'Hanken Grotesk Variable'`)));
const sieges = creerSieges(), scene = new Scene(toile, sieges);

// `?film` : l'horloge est pilotée image par image par outils/film.mjs
const film = new URLSearchParams(location.search).has('film');
let nombre = 2, groupe: Siege[] = [], vise: Siege[] | null = null, bonnes = false, seance = false, devant: Voisin = 'personne';

const reperes = new THREE.InstancedMesh(geoDossier, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), MAX);
reperes.count = 0; reperes.frustumCulled = false; scene.ajouter(reperes);

const nommer = (g: Siege[]) => `Rang ${lettre(g[0].rang)}, ${g.length > 1 ? `places ${g[0].place} à ${g[g.length - 1].place}` : `place ${g[0].place}`}`;
const assis = (g: Siege[]) => g[Math.floor((g.length - 1) / 2)];
const pct = (x: number) => (x > 0 && x < 0.01 ? 'moins de 1' : String(Math.round(x * 100)));

// ---------- Textes ----------
function ecrire() {
  const v = scene.vue, maq = v.type === 'maquette';
  $('titre').textContent = maq ? TITRE : nommer(groupe);
  $('sous').textContent = v.type === 'place' ? juger(v.siege).texte : SEANCE;
  for (const id of ['retour', 'blocDevant', 'seance', 'prendre']) $(id).hidden = maq;
  for (const id of ['blocNombre', 'bonnes', 'trouver']) $(id).hidden = !maq;
  $('nombre').textContent = String(nombre);
  $<HTMLButtonElement>('moins').disabled = nombre === 1; $<HTMLButtonElement>('plus').disabled = nombre === MAX;
  $('trouver').textContent = nombre > 1 ? 'Nous placer au mieux' : 'Me placer au mieux';
  $('seance').textContent = seance ? 'Rallumer la salle' : 'Lancer le film';
  $('seance').setAttribute('aria-pressed', String(seance)); $('bonnes').setAttribute('aria-pressed', String(bonnes));
  $('prendre').textContent = `Réserver, ${francs(PRIX * groupe.length)}`;
  if (v.type === 'place') {
    const premier = v.siege.rang === 1, part = premier ? 0 : partCachee(v.siege, sol(v.siege.rang - 2), devant);
    $('cache').textContent = premier ? 'Premier rang' : part ? `Cache ${pct(part)} % de l'écran` : "Tu vois tout l'écran";
    document.querySelectorAll<HTMLButtonElement>('[data-devant]').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.devant === devant)); b.disabled = premier; });
  }
  document.body.dataset.fond = maq ? (seance ? 'sombre' : 'clair') : seance ? 'noir' : 'image';
  requestAnimationFrame(() => {
    scene.decalageBas = innerHeight - $('socle').getBoundingClientRect().top;
    scene.decalageHaut = maq ? $('hero').getBoundingClientRect().bottom : 56;
  });
}
const base = film ? 'https://aronaboye.github.io/salle-cinema/' : location.href.split('#')[0];
const lien = () => (scene.vue.type === 'place' ? `${base}#${lettre(groupe[0].rang)}/${groupe[0].place}/${groupe.length}` : base);

// ---------- Déplacements ----------
function versPlace(g: Siege[]) {
  groupe = g; const s = assis(g);
  const occupe = sieges.find((t) => t.rang === s.rang - 1 && Math.abs(t.x - s.x) < 0.01);
  devant = occupe && !occupe.libre ? 'moyen' : 'personne';
  scene.salle.asseoir(g.filter((t) => t !== s), new Set(occupe ? [s, occupe] : [s])); scene.placerDevant(devant, s);
  colorer(false); viser(null); scene.ombres();
  scene.aller({ type: 'place', siege: s }); ecrire();
  history.replaceState(null, '', '#' + lien().split('#')[1]);
}
function versMaquette() {
  scene.aller({ type: 'maquette' }, 2.2); scene.placerDevant('personne', null); scene.salle.asseoir([], null); scene.ombres();
  if (seance) { seance = false; scene.eteindre(false); }
  scene.zoom = 1; viser(null); ecrire();
  history.replaceState(null, '', location.pathname + location.search);
}
function colorer(oui: boolean) { bonnes = oui; scene.salle.teinter(oui ? new Set(sieges.filter((s) => juger(s).bonne)) : null); }

// ---------- Survol ----------
const tmp = new THREE.Object3D(), p3 = new THREE.Vector3();
function viser(g: Siege[] | null) {
  vise = g; reperes.count = g?.length ?? 0;
  g?.forEach((s, i) => { tmp.position.set(s.x, s.y + 0.02, s.z); tmp.scale.setScalar(1.08); tmp.updateMatrix(); reperes.setMatrixAt(i, tmp.matrix); });
  reperes.instanceMatrix.needsUpdate = true;
  toile.classList.toggle('vise', !!g);
  if (!g) bulle.hidden = true;
}
const ecran = (s: Siege) => { p3.set(s.x, s.y + 0.75, s.z).project(scene.camera); return [((p3.x + 1) / 2) * innerWidth, ((1 - p3.y) / 2) * innerHeight]; };
function montrer(s: Siege) {
  const g = groupeAutour(sieges, s, nombre), [x, y] = ecran(g ? assis(g) : s);
  viser(g);
  bulle.hidden = false;
  bulle.innerHTML = g ? `<b>${nommer(g)}</b>${juger(assis(g)).texte}` : `<b>Rang ${lettre(s.rang)}, place ${s.place}</b>${s.libre ? `Pas ${nombre} places libres ici` : 'Déjà prise'}`;
  const r = bulle.getBoundingClientRect();
  bulle.style.transform = `translate(${borne(x - r.width / 2, 8, innerWidth - r.width - 8)}px, ${Math.max(y - r.height - 26, 8)}px)`;
}
function regarder(x: number, y: number) {
  if (!scene.arrive || scene.vue.type === 'place') return viser(null);
  let mieux: Siege | null = null, dMin = 24;
  for (const s of sieges) { const [a, b] = ecran(s), d = Math.hypot(a - x, b - y); if (d < dMin) { dMin = d; mieux = s; } }
  if (mieux) montrer(mieux); else viser(null);
}

// ---------- Souris, doigts, clavier ----------
const doigts = new Map<number, { x: number; y: number }>();
let glisse = 0, ecart = 0, curseur: Siege | null = null;
toile.addEventListener('pointerdown', (e) => { toile.setPointerCapture(e.pointerId); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY }); glisse = 0; ecart = 0; });
toile.addEventListener('pointermove', (e) => {
  const d = doigts.get(e.pointerId);
  if (!d) { if (e.pointerType === 'mouse') regarder(e.clientX, e.clientY); return; }
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  d.x = e.clientX; d.y = e.clientY;
  if (doigts.size === 2) {
    const [a, b] = [...doigts.values()], n = Math.hypot(a.x - b.x, a.y - b.y);
    if (ecart) zoomer(ecart / n);
    ecart = n; glisse = 99; return;
  }
  glisse += Math.abs(dx) + Math.abs(dy);
  if (glisse < 6) return;
  toile.classList.add('tire'); viser(null); tourner(dx, dy);
});
for (const t of ['pointerup', 'pointercancel'] as const) toile.addEventListener(t, (e) => {
  doigts.delete(e.pointerId); toile.classList.remove('tire');
  if (t === 'pointerup' && glisse < 6) { regarder(e.clientX, e.clientY); if (vise) versPlace(vise); }
});
toile.addEventListener('pointerleave', () => viser(null));
toile.addEventListener('wheel', (e) => { e.preventDefault(); zoomer(Math.exp(e.deltaY * 0.0011)); }, { passive: false });

function tourner(dx: number, dy: number) {
  if (scene.vue.type === 'maquette') { scene.touche = true; scene.theta -= dx * 0.005; scene.phi = borne(scene.phi - dy * 0.004, 0.1, 1.2); return; }
  const k = (scene.camera.fov / innerHeight) * 0.0175;
  scene.lacet += dx * k; scene.tangage = borne(scene.tangage + dy * k, -0.8, 1);
}
function zoomer(k: number) {
  if (scene.vue.type === 'place') scene.focale = borne(scene.focale * k, 0.4, 1.3); else scene.zoom = borne(scene.zoom * k, 0.45, 1.3);
}
addEventListener('keydown', (e) => {
  if (billet.open) return;
  if (e.key === 'Escape' && scene.vue.type === 'place') return versMaquette();
  const f: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, d = f[e.key];
  if (scene.vue.type === 'place') { if (d) { e.preventDefault(); tourner(-40 * d[0], -30 * d[1]); } return; }
  // Sur la maquette : les flèches passent d'un siège à l'autre, Entrée s'assoit
  if (d) {
    e.preventDefault();
    const c = curseur ?? sieges.find((s) => s.rang === 8 && s.place === 9)!;
    curseur = curseur ? sieges.find((s) => s.rang === c.rang + d[1] && s.place === c.place + d[0]) ?? c : c;
    montrer(curseur);
  }
  if (e.key === 'Enter' && vise && document.activeElement === toile) versPlace(vise);
});

// ---------- Boutons ----------
$('moins').onclick = () => { nombre = Math.max(1, nombre - 1); ecrire(); };
$('plus').onclick = () => { nombre = Math.min(MAX, nombre + 1); ecrire(); };
$('bonnes').onclick = () => { colorer(!bonnes); ecrire(); };
$('trouver').onclick = () => { const g = meilleurGroupe(sieges, nombre); if (g) versPlace(g); };
$('retour').onclick = versMaquette;
$('seance').onclick = () => { seance = !seance; scene.eteindre(seance); ecrire(); };
document.querySelectorAll<HTMLButtonElement>('[data-devant]').forEach((b) => (b.onclick = () => {
  if (scene.vue.type !== 'place') return;
  devant = b.dataset.devant as Voisin; scene.placerDevant(devant, scene.vue.siege); ecrire();
}));
$('prendre').onclick = () => {
  const v = scene.vue; if (v.type !== 'place') return;
  const d = $<HTMLCanvasElement>('dessin');
  dessinerBillet(d, TITRE, groupe, juger(v.siege).texte, lien());
  d.setAttribute('aria-label', `${TITRE}, ${nommer(groupe)}. Billet de démonstration, sans valeur.`);
  $('copier').textContent = 'Copier le lien';
  billet.showModal();
};
$('fermer').onclick = () => billet.close();
$('copier').onclick = async () => {
  try { await navigator.clipboard.writeText(lien()); $('copier').textContent = 'Lien copié'; }
  catch { $('copier').textContent = 'Copie refusée'; }
};
$('telecharger').onclick = () => {
  const a = document.createElement('a');
  a.href = $<HTMLCanvasElement>('dessin').toDataURL('image/png'); a.download = 'billet-demo.png'; a.click();
};
addEventListener('resize', ecrire);

// ---------- Démarrage ----------
ecrire(); scene.image(0);
{
  const [r, p, n] = location.hash.slice(1).split('/'), s = sieges.find((s) => lettre(s.rang) === r && s.place === +p), k = +n;
  if (s && k >= 1 && k <= MAX) {
    const g = sieges.filter((t) => t.rang === s.rang && t.bloc === s.bloc && t.place >= s.place && t.place < s.place + k);
    if (g.length === k && g.every((t) => t.libre)) { nombre = k; versPlace(g); }
  }
}
if (film) {
  scene.pixels = 2; scene.cadrer();
  Object.assign(window, { film: { scene, sieges, ecran, GIRON, image: (dt: number) => scene.image(dt) } });
} else {
  let avant = performance.now();
  scene.rendu.setAnimationLoop((t) => { scene.image(borne((t - avant) / 1000, 0, 0.05)); avant = t; });
}
